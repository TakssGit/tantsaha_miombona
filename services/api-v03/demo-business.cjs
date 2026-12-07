'use strict';

// Appelé exclusivement dans la transaction de démarrage du mode --demo.
module.exports = function seedBusinessDemo(db, now) {
  const admin = db.prepare("SELECT id FROM users WHERE email='admin@tantsaha.test'").get().id;
  const customer = db.prepare("SELECT id FROM users WHERE email='consommateur@tantsaha.test'").get().id;
  const distributor = db.prepare("SELECT id FROM users WHERE email='distributeur@tantsaha.test'").get().id;
  const producer = db.prepare('INSERT INTO producers(name,parcel) VALUES(?,?)');
  const lot = db.prepare(`INSERT INTO lots(producer_id,collected_on,collected_g,received_on,received_g,accepted_g,grade,note)
    VALUES(?,?,?,?,?,?,?,?)`);
  const finished = db.prepare('INSERT INTO batches(product,made_on,output_g) VALUES(?,?,?)');
  const consume = db.prepare('INSERT INTO batch_inputs(batch_id,lot_id,input_g) VALUES(?,?,?)');
  const product = db.prepare(`INSERT OR IGNORE INTO managed_products
    (id,kind,name,category,unit,price,image,description,published,updated_at)
    VALUES(?,'TRANSFORME',?,?,?,?,?,?,1,?)`);
  const movement = db.prepare(`INSERT INTO inventory_moves(product_id,delta,actor_id,request_key,batch_id,used_g,note)
    VALUES(?,?,?,?,?,?,?)`);
  const dates = [9,6,3].map(days => new Date(Date.parse(now)-days*86400000).toISOString().slice(0,10));
  const samples = [
    ['TM10-SAUCE','Sauce tomate artisanale','Sauces','Bouteille 350 g',6500,'sauce-tomate-artisanale','Collectif d’Ankazobe','Parcelle Amont',350,40],
    ['TM10-PUREE','Purée de tomates','Conserves','Bocal 250 g',5000,'puree-tomates','Collectif d’Ambatolampy','Parcelle Centrale',250,60],
    ['TM10-COULIS','Coulis de tomates','Sauces','Bouteille 300 g',6200,'coulis-basilic','Collectif d’Arivonimamo','Parcelle Basse',300,50],
  ];
  samples.forEach(([id,name,category,unit,price,image,group,parcel,grams,units],index) => {
    const date = dates[index];
    const grower = producer.run(group,parcel).lastInsertRowid;
    const input = lot.run(grower,date,42000,date,41000,39000,index===1?'B':'A','Écart de tri et de pesée').lastInsertRowid;
    const batch = finished.run(name,date,18000).lastInsertRowid;
    consume.run(batch,input,28000);
    if (product.run(id,name,category,unit,price,'assets/images/catalogue_v03/'+image+'.webp','Produit de démonstration conditionné.',now).changes) {
      movement.run(id,units,admin,'seed-v10-stock-'+index,batch,grams*units,'Conditionnement de démonstration');
    }
  });
  const find = db.prepare("SELECT id,price FROM managed_products WHERE id=? AND currency='Ar' AND published=1");
  const productA = find.get('TM10-SAUCE'), productB = find.get('TM10-PUREE');
  if (productA && productB && db.prepare("SELECT SUM(delta) AS n FROM inventory_moves WHERE product_id=?").get(productA.id).n >= 4) {
    const order = db.prepare("INSERT INTO sales_orders(customer_id,request_key,status) VALUES(?,?,?)");
    const line = db.prepare("INSERT INTO sales_order_lines VALUES(?,?,?,?)");
    const sold = order.run(customer,'seed-v10-sale-01','VENDUE').lastInsertRowid;
    line.run(sold,productA.id,productA.price,4);
    const sale = db.prepare("INSERT INTO sales_receipts(order_id,actor_id,amount) VALUES(?,?,?)").run(sold,admin,productA.price*4).lastInsertRowid;
    db.prepare(`INSERT INTO inventory_moves(product_id,delta,actor_id,sale_id,note)
      VALUES(?,-4,?,?,'Vente de démonstration')`).run(productA.id,admin,sale);
    const pending = order.run(distributor,'seed-v10-draft-01','BROUILLON').lastInsertRowid;
    line.run(pending,productB.id,productB.price,12);
  }
  db.prepare("INSERT INTO inquiries(user_id,message,created_at) VALUES(?,?,?)")
    .run(distributor,'Je souhaite connaître les modalités de retrait au point de collecte.',now);
  db.prepare("INSERT INTO contact_requests(request_key,name,email,subject,message) VALUES(?,?,?,?,?)")
    .run('seed-v10-contact-01','Épicerie de démonstration','epicerie@tantsaha.test','Catalogue produits','Je souhaite obtenir les disponibilités pour la semaine prochaine.');
};
