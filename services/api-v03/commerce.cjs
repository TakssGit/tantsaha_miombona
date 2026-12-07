'use strict';

const { InputError } = require('./read-json.cjs');
const buyers = new Set(['ADMIN', 'DISTRIBUTEUR', 'CONSOMMATEUR']);
const integer = (value, max = 1000000) => Number.isSafeInteger(value) && value > 0 && value <= max;
const validKey = value => typeof value === 'string' && /^[a-zA-Z0-9_-]{12,80}$/.test(value);
const fail = (status, message) => { throw new InputError(status, message); };

function transaction(db, apply) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = apply();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function setup(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS sales_orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL REFERENCES users(id),
      request_key TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'BROUILLON' CHECK(status IN ('BROUILLON','VENDUE','ANNULEE','SUPPRIMEE')),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      revision INTEGER NOT NULL DEFAULT 0,
      UNIQUE(customer_id,request_key)
    );
    CREATE TABLE IF NOT EXISTS sales_order_lines (
      order_id INTEGER NOT NULL REFERENCES sales_orders(id) ON DELETE CASCADE,
      product_id TEXT NOT NULL REFERENCES managed_products(id),
      unit_price INTEGER NOT NULL CHECK(unit_price >= 0),
      quantity INTEGER NOT NULL CHECK(quantity > 0),
      PRIMARY KEY(order_id,product_id)
    );
    CREATE TABLE IF NOT EXISTS sales_receipts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL UNIQUE REFERENCES sales_orders(id),
      actor_id INTEGER NOT NULL REFERENCES users(id),
      amount INTEGER NOT NULL CHECK(amount >= 0),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS inventory_moves (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id TEXT NOT NULL REFERENCES managed_products(id),
      delta INTEGER NOT NULL CHECK(delta <> 0),
      actor_id INTEGER NOT NULL REFERENCES users(id),
      request_key TEXT,
      sale_id INTEGER REFERENCES sales_receipts(id),
      batch_id INTEGER REFERENCES batches(id),
      used_g INTEGER NOT NULL DEFAULT 0 CHECK(used_g >= 0),
      note TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(actor_id,request_key),
      UNIQUE(sale_id,product_id)
    );
    CREATE INDEX IF NOT EXISTS idx_inventory_product ON inventory_moves(product_id);
    CREATE INDEX IF NOT EXISTS idx_inventory_batch ON inventory_moves(batch_id);
    CREATE INDEX IF NOT EXISTS idx_order_line_product ON sales_order_lines(product_id);
  `);
  const products = db.prepare(`SELECT p.id,p.name,p.unit,p.price,p.published,p.currency,
    COALESCE(m.balance,0) AS balance FROM managed_products p
    LEFT JOIN (SELECT product_id,SUM(delta) balance FROM inventory_moves GROUP BY product_id) m ON p.id=m.product_id
    WHERE p.currency='Ar' AND (?=1 OR p.published=1) ORDER BY p.name,p.id`);
  const quantity = db.prepare('SELECT COALESCE(SUM(delta),0) AS balance FROM inventory_moves WHERE product_id=?');
  const selectProduct = db.prepare('SELECT id,price,published,currency FROM managed_products WHERE id=?');
  const selectOrder = db.prepare('SELECT * FROM sales_orders WHERE id=?');
  const selectLines = db.prepare(`SELECT l.product_id,p.name,l.quantity,l.unit_price FROM sales_order_lines l
    JOIN managed_products p ON p.id=l.product_id WHERE l.order_id=? ORDER BY l.product_id`);
  const insertLine = db.prepare('INSERT INTO sales_order_lines(order_id,product_id,unit_price,quantity) VALUES(?,?,?,?)');
  const selectBatch = db.prepare('SELECT id,product,output_g FROM batches WHERE id=?');
  const batchUsed = db.prepare('SELECT COALESCE(SUM(used_g),0) AS used FROM inventory_moves WHERE batch_id=?');
  const draft = db.prepare('INSERT INTO sales_orders(customer_id,request_key) VALUES(?,?)');
  const orderByKey = db.prepare('SELECT id FROM sales_orders WHERE customer_id=? AND request_key=?');
  const sale = db.prepare('INSERT INTO sales_receipts(order_id,actor_id,amount) VALUES(?,?,?)');
  const move = db.prepare('INSERT INTO inventory_moves(product_id,delta,actor_id,request_key,sale_id,batch_id,used_g,note) VALUES(?,?,?,?,?,?,?,?)');

  function owned(id, user) {
    const order = selectOrder.get(id);
    if (!order || (user.role !== 'ADMIN' && order.customer_id !== user.id)) fail(404, 'Commande introuvable');
    return order;
  }

  function setLines(orderId, input, admin) {
    if (!Array.isArray(input) || !input.length || input.length > 20 ||
        input.some(line => !line || typeof line.product_id !== 'string' || !integer(line.quantity, 10000)) ||
        new Set(input.map(line => line.product_id)).size !== input.length) {
      fail(400, 'Renseignez de 1 à 20 produits distincts et des quantités entières positives.');
    }
    const lines = input.map(line => {
      const product = selectProduct.get(line.product_id);
      if (!product || product.currency !== 'Ar' || (!admin && !product.published)) fail(400, 'Produit indisponible.');
      return [product.id, product.price, line.quantity];
    });
    db.prepare('DELETE FROM sales_order_lines WHERE order_id=?').run(orderId);
    for (const line of lines) insertLine.run(orderId, ...line);
  }

  function postSale(order, user, audit) {
    const existing = db.prepare('SELECT id,amount FROM sales_receipts WHERE order_id=?').get(order.id);
    if (existing) return existing;
    if (order.status !== 'BROUILLON') fail(409, 'La commande ne peut plus être vendue.');
    const lines = selectLines.all(order.id);
    if (!lines.length) fail(409, 'La commande est vide.');
    for (const line of lines) {
      if (quantity.get(line.product_id).balance < line.quantity) fail(409, 'Stock insuffisant pour ' + line.name);
    }
    const amount = lines.reduce((sum, line) => sum + line.quantity * line.unit_price, 0);
    const id = Number(sale.run(order.id,user.id,amount).lastInsertRowid);
    for (const line of lines) move.run(line.product_id,-line.quantity,user.id,null,id,null,0,'Vente');
    db.prepare("UPDATE sales_orders SET status='VENDUE',revision=revision+1 WHERE id=?").run(order.id);
    audit(user.id,'commerce.sale:'+id);
    return {id,amount};
  }

  function registerMove(body, user, audit) {
    if (!validKey(body.key)) fail(400, 'Identifiant de demande invalide.');
    const prior = db.prepare('SELECT id FROM inventory_moves WHERE actor_id=? AND request_key=?').get(user.id,body.key);
    if (prior) return {id:prior.id,replayed:true};
    const note = typeof body.note === 'string' ? body.note.trim() : '';
    if (typeof body.product_id !== 'string' || !selectProduct.get(body.product_id) ||
        !Number.isInteger(body.delta) || !integer(Math.abs(body.delta)) || note.length < 3 || note.length > 200) {
      fail(400,'Produit, quantité entière et motif de mouvement requis.');
    }
    if (quantity.get(body.product_id).balance + body.delta < 0) fail(409,'Stock insuffisant.');
    const batchId = body.batch_id ?? null;
    let used = 0;
    if (batchId !== null) {
      if (!integer(batchId, Number.MAX_SAFE_INTEGER) || body.delta < 1 || !integer(body.grams_per_unit)) fail(400,'Conditionnement invalide.');
      const batch = selectBatch.get(batchId);
      used = body.grams_per_unit * body.delta;
      if (!batch || batchUsed.get(batchId).used + used > batch.output_g) fail(409,'Masse disponible du lot fini insuffisante.');
    }
    const id = Number(move.run(body.product_id,body.delta,user.id,body.key,null,batchId,used,note).lastInsertRowid);
    audit(user.id,'commerce.stock:'+id);
    return {id,replayed:false};
  }

  function state(user, admin) {
    const orders = db.prepare(`SELECT o.id,o.status,o.revision,o.created_at,u.name AS customer,
      r.id AS sale_id,r.amount FROM sales_orders o JOIN users u ON u.id=o.customer_id
      LEFT JOIN sales_receipts r ON r.order_id=o.id
      WHERE o.status<>'SUPPRIMEE' AND (?=1 OR o.customer_id=?) ORDER BY o.id DESC`).all(Number(admin),user.id);
    const orderMap = new Map(orders.map(order => [order.id, {...order,lines:[]}]));
    for (const line of db.prepare(`SELECT l.order_id,l.product_id,p.name,l.quantity,l.unit_price
      FROM sales_order_lines l JOIN managed_products p ON p.id=l.product_id
      JOIN sales_orders o ON o.id=l.order_id WHERE o.status<>'SUPPRIMEE' AND (?=1 OR o.customer_id=?) ORDER BY l.product_id`).iterate(Number(admin),user.id)) {
      orderMap.get(line.order_id).lines.push(line);
    }
    return {
      admin,
      products:products.all(Number(admin)),
      orders:[...orderMap.values()],
      customers:admin ? db.prepare("SELECT id,name,role FROM users WHERE role IN ('ADMIN','DISTRIBUTEUR','CONSOMMATEUR') ORDER BY name").all() : [],
      batches:admin ? db.prepare(`SELECT b.id,b.product,b.output_g-COALESCE(m.used,0) AS available_g
        FROM batches b LEFT JOIN (SELECT batch_id,SUM(used_g) AS used FROM inventory_moves
        WHERE batch_id IS NOT NULL GROUP BY batch_id) m ON b.id=m.batch_id ORDER BY b.id DESC`).all() : [],
      movements:admin ? db.prepare(`SELECT m.id,p.name,m.delta,m.note,m.sale_id,m.batch_id,m.used_g,m.created_at
        FROM inventory_moves m JOIN managed_products p ON p.id=m.product_id ORDER BY m.id DESC LIMIT 100`).all() : [],
      totals:admin ? db.prepare('SELECT COUNT(*) AS sales,COALESCE(SUM(amount),0) AS revenue FROM sales_receipts').get() : null,
    };
  }

  return async function handle(req,res,path,respond,readBody,user,audit) {
    if (!path.startsWith('/api/commerce/')) return false;
    if (!user) fail(401,'Connexion requise.');
    if (!buyers.has(user.role)) fail(403,'Module réservé aux acheteurs et à l’administration.');
    const admin = user.role === 'ADMIN';
    const send = (status, body) => { respond(res,status,body); return true; };
    if (path === '/api/commerce/state' && req.method === 'GET') return send(200,state(user,admin));
    if (path === '/api/commerce/movements' && req.method === 'POST') {
      if (!admin) fail(403,'Administrateur requis.');
      const body = await readBody(req);
      const result = transaction(db,() => registerMove(body,user,audit));
      return send(result.replayed ? 200 : 201,result);
    }
    if (path === '/api/commerce/orders' && req.method === 'POST') {
      const body = await readBody(req);
      if (!validKey(body.key)) fail(400,'Identifiant de demande invalide.');
      const customer = admin ? body.customer_id ?? user.id : user.id;
      if (!integer(customer, Number.MAX_SAFE_INTEGER)) fail(400,'Acheteur invalide.');
      const result = transaction(db,() => {
        const owner = db.prepare('SELECT role FROM users WHERE id=?').get(customer);
        if (!owner || !buyers.has(owner.role)) fail(400,'Acheteur invalide.');
        const prior = orderByKey.get(customer,body.key);
        if (prior) {
          if (selectOrder.get(prior.id).status === 'SUPPRIMEE') fail(409,'Ce brouillon a été supprimé.');
          return {id:prior.id,replayed:true};
        }
        const id = Number(draft.run(customer,body.key).lastInsertRowid);
        setLines(id,body.lines,admin);
        audit(user.id,'commerce.create:'+id);
        return {id,replayed:false};
      });
      return send(result.replayed ? 200 : 201,result);
    }
    const match = /^\/api\/commerce\/orders\/([1-9]\d*)(?:\/(sell|cancel))?$/.exec(path);
    if (!match || !integer(Number(match[1]),Number.MAX_SAFE_INTEGER)) fail(404,'Action introuvable.');
    const id = Number(match[1]), action = match[2], method = req.method;
    if (action === 'sell' && !admin) fail(403,'Administrateur requis.');
    if ((!action && !['PUT','DELETE'].includes(method)) || (action && method !== 'POST')) fail(405,'Méthode non autorisée.');
    const body = method === 'DELETE' ? null : await readBody(req);
    const result = transaction(db,() => {
      const order = owned(id,user);
      if (action === 'sell' && order.status === 'VENDUE') return postSale(order,user,audit);
      if (action === 'cancel' && order.status === 'ANNULEE') return {id};
      if (order.status !== 'BROUILLON') fail(409,'Seuls les brouillons sont modifiables.');
      if (body && body.revision !== order.revision) fail(409,'La commande a changé. Actualisez avant de continuer.');
      if (!body && Number(new URL(req.url,'http://localhost').searchParams.get('revision') ?? -1) !== order.revision) {
        fail(409,'La commande a changé. Actualisez avant de continuer.');
      }
      if (action === 'sell') return postSale(order,user,audit);
      if (action === 'cancel') db.prepare("UPDATE sales_orders SET status='ANNULEE',revision=revision+1 WHERE id=?").run(id);
      else if (method === 'DELETE') {
        db.prepare('DELETE FROM sales_order_lines WHERE order_id=?').run(id);
        db.prepare("UPDATE sales_orders SET status='SUPPRIMEE',revision=revision+1 WHERE id=?").run(id);
      }
      else {
        setLines(id,body.lines,admin);
        db.prepare('UPDATE sales_orders SET revision=revision+1 WHERE id=?').run(id);
      }
      audit(user.id,'commerce.'+(action ?? method.toLowerCase())+':'+id);
      return {id};
    });
    return send(200,result);
  };
}

module.exports = { setup };
