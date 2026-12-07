'use strict';

module.exports = function setupOperations(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS producers(id INTEGER PRIMARY KEY, name TEXT NOT NULL, parcel TEXT NOT NULL, UNIQUE(name,parcel));
    CREATE TABLE IF NOT EXISTS lots(
      id INTEGER PRIMARY KEY, producer_id INTEGER NOT NULL REFERENCES producers(id),
      collected_on TEXT NOT NULL, collected_g INTEGER NOT NULL CHECK(collected_g>0),
      received_on TEXT, received_g INTEGER, accepted_g INTEGER, grade TEXT, note TEXT
    );
    CREATE TABLE IF NOT EXISTS batches(
      id INTEGER PRIMARY KEY, product TEXT NOT NULL, made_on TEXT NOT NULL, output_g INTEGER NOT NULL CHECK(output_g>0)
    );
    CREATE TABLE IF NOT EXISTS batch_inputs(
      batch_id INTEGER REFERENCES batches(id), lot_id INTEGER REFERENCES lots(id),
      input_g INTEGER NOT NULL CHECK(input_g>0), PRIMARY KEY(batch_id,lot_id)
    );
  `);
  const date = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value;
  const clean = (value, max=120) => typeof value === 'string' ? value.trim().slice(0,max) : '';
  const grams = value => Number.isSafeInteger(value) && value >= 0 && value <= 1_000_000_000;
  db.exec('CREATE INDEX IF NOT EXISTS idx_lots_producer ON lots(producer_id); CREATE INDEX IF NOT EXISTS idx_batch_inputs_lot ON batch_inputs(lot_id);');
  const listLots = `SELECT l.*, p.name AS producer,
    l.accepted_g - COALESCE((SELECT SUM(input_g) FROM batch_inputs WHERE lot_id=l.id),0) AS available_g
    FROM lots l JOIN producers p ON p.id=l.producer_id`;

  return async function handle(req, res, pathname, respond, readBody, user, audit) {
    if (!pathname.startsWith('/api/operations/')) return false;
    function send(code, body) { respond(res, code, body); return true; }
    const invalid = message => send(400, {error:message});
    if (!user) return send(401,{error:'Connexion requise'});
    if (user.role !== 'ADMIN') return send(403,{error:'Accès réservé aux administrateurs du pilote'});
    const route = pathname.slice('/api/operations/'.length);
    if (req.method === 'GET' && route === 'state') {
      return send(200,{
        producers:db.prepare('SELECT * FROM producers ORDER BY name,parcel').all(),
        lots:db.prepare(listLots+' ORDER BY l.id DESC').all(),
        batches:db.prepare(`SELECT b.*, i.lot_id, i.input_g FROM batches b
          JOIN batch_inputs i ON i.batch_id=b.id ORDER BY b.id DESC,i.lot_id`).all()
      });
    }
    const editable = /^(producers|lots)\/([1-9]\d*)$/.exec(route);
    if (editable && ['PUT','DELETE'].includes(req.method)) {
      const [, table, rawId] = editable;
      const id = Number(rawId);
      if (!Number.isSafeInteger(id)) return invalid('Référence invalide');
      const body = req.method === 'PUT' ? await readBody(req) : null;
      const isProducer = table === 'producers';
      const name = clean(body?.name), parcel = clean(body?.parcel);
      if (body && isProducer && (!name || !parcel)) return invalid('Producteur et parcelle obligatoires');
      if (body && !isProducer && (!Number.isSafeInteger(body.producer_id) || !date(body.collected_on) ||
          !grams(body.collected_g) || body.collected_g === 0)) return invalid('Producteur, date et poids positif obligatoires');

      db.exec('BEGIN IMMEDIATE');
      try {
        const row = db.prepare('SELECT * FROM ' + table + ' WHERE id=?').get(id);
        const protectedRow = isProducer ? db.prepare('SELECT 1 FROM lots WHERE producer_id=? LIMIT 1').get(id) : row?.received_on;
        if (!row || protectedRow) {
          db.exec('ROLLBACK');
          return send(row ? 409 : 404,{error:row ? 'Enregistrement lié. La modification directe est interdite.' : 'Référence introuvable'});
        }
        if (body && !isProducer && !db.prepare('SELECT id FROM producers WHERE id=?').get(body.producer_id)) {
          db.exec('ROLLBACK');
          return invalid('Producteur introuvable');
        }
        if (!body) db.prepare('DELETE FROM ' + table + ' WHERE id=?').run(id);
        else if (isProducer) {
          const changed = db.prepare('UPDATE OR IGNORE producers SET name=?,parcel=? WHERE id=?').run(name,parcel,id);
          if (!changed.changes) {
            db.exec('ROLLBACK');
            return send(409,{error:'Cette parcelle existe pour ce producteur'});
          }
        } else db.prepare('UPDATE lots SET producer_id=?,collected_on=?,collected_g=? WHERE id=?')
          .run(body.producer_id,body.collected_on,body.collected_g,id);
        audit(user.id,table+'.'+req.method.toLowerCase()+':'+id);
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
      return send(200,{id});
    }
    if (req.method !== 'POST') return send(404,{error:'Opération introuvable'});
    const d = await readBody(req);
    if (route === 'producers') {
      const name = clean(d.name), parcel = clean(d.parcel);
      if (!name || !parcel) return invalid('Producteur et parcelle obligatoires');
      const result = db.prepare('INSERT OR IGNORE INTO producers(name,parcel) VALUES (?,?)').run(name,parcel);
      if (!result.changes) return send(409,{error:'Cette parcelle existe pour ce producteur'});
      audit(user.id,'producer.create:'+result.lastInsertRowid);
      return send(201,{id:result.lastInsertRowid});
    }
    if (route === 'lots') {
      if (!Number.isSafeInteger(d.producer_id) || !db.prepare('SELECT id FROM producers WHERE id=?').get(d.producer_id) ||
          !date(d.collected_on) || !grams(d.collected_g) || d.collected_g===0)
        return invalid('Producteur, date et poids positif obligatoires');
      const result = db.prepare('INSERT INTO lots(producer_id,collected_on,collected_g) VALUES (?,?,?)')
        .run(d.producer_id,d.collected_on,d.collected_g);
      audit(user.id,'lot.create:'+result.lastInsertRowid);
      return send(201,{id:result.lastInsertRowid});
    }
    if (route === 'receipt') {
      const lot = Number.isSafeInteger(d.lot_id) && db.prepare('SELECT * FROM lots WHERE id=?').get(d.lot_id);
      if (!lot) return invalid('Lot introuvable');
      if (lot.received_on) return send(409,{error:'Réception déjà enregistrée'});
      const note = clean(d.note,500);
      if (!date(d.received_on) || d.received_on<lot.collected_on || !grams(d.received_g) || d.received_g===0 ||
          !grams(d.accepted_g) || d.accepted_g>d.received_g || !['A','B','C','REJET'].includes(d.grade) ||
          (d.grade==='REJET') !== (d.accepted_g===0) ||
          ((d.received_g!==lot.collected_g || d.accepted_g!==d.received_g || d.grade==='C') && !note))
        return invalid('Vérifiez la date, la classe, les poids et le motif de tout écart');
      db.exec('BEGIN IMMEDIATE');
      try {
        const result = db.prepare('UPDATE lots SET received_on=?,received_g=?,accepted_g=?,grade=?,note=? WHERE id=? AND received_on IS NULL')
          .run(d.received_on,d.received_g,d.accepted_g,d.grade,note,d.lot_id);
        if (!result.changes) {
          db.exec('ROLLBACK');
          return send(409,{error:'Réception déjà enregistrée'});
        }
        audit(user.id,'lot.receive:'+d.lot_id);
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
      return send(201,{id:d.lot_id});
    }
    if (route === 'batches') {
      const product = clean(d.product), inputs = d.inputs;
      if (!product || !date(d.made_on) || !grams(d.output_g) || d.output_g===0 ||
          !Array.isArray(inputs) || !inputs.length || inputs.length>50 ||
          inputs.some(i => !i || !Number.isSafeInteger(i.lot_id) || !grams(i.input_g) || i.input_g===0) ||
          new Set(inputs.map(i=>i.lot_id)).size!==inputs.length)
        return invalid('Renseignez le produit, la date, la production et les lots consommés');
      db.exec('BEGIN IMMEDIATE');
      try {
        const getLot = db.prepare(listLots+' WHERE l.id=?');
        let total = 0;
        for (const i of inputs) {
          const lot = getLot.get(i.lot_id);
          if (!lot?.received_on || d.made_on<lot.received_on || lot.available_g<i.input_g) {
            db.exec('ROLLBACK');
            return invalid('Date ou quantité disponible incompatible pour le lot '+i.lot_id);
          }
          total += i.input_g;
        }
        if (d.output_g>total) {
          db.exec('ROLLBACK');
          return invalid('Le poids produit dépasse le poids des tomates consommées');
        }
        const result = db.prepare('INSERT INTO batches(product,made_on,output_g) VALUES (?,?,?)')
          .run(product,d.made_on,d.output_g);
        const insert = db.prepare('INSERT INTO batch_inputs(batch_id,lot_id,input_g) VALUES (?,?,?)');
        for (const i of inputs) insert.run(result.lastInsertRowid,i.lot_id,i.input_g);
        audit(user.id,'batch.create:'+result.lastInsertRowid);
        db.exec('COMMIT');
        return send(201,{id:result.lastInsertRowid});
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    }
    return send(404,{error:'Opération introuvable'});
  };
};
