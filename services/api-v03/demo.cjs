'use strict';

const accounts = [
  ['admin', 'ADMIN', 'Administration'],
  ['producteur', 'PRODUCTEUR', 'Producteur'],
  ['point-focal', 'POINT_FOCAL', 'Point focal'],
  ['transformateur', 'TRANSFORMATEUR', 'Transformateur'],
  ['distributeur', 'DISTRIBUTEUR', 'Distributeur'],
  ['consommateur', 'CONSOMMATEUR', 'Consommateur'],
];
const password = 'Tantsaha-Demo-2026!';

module.exports = function seedDemo(db, hashPassword) {
  const create = db.prepare('INSERT OR IGNORE INTO users(email,name,role,pass_hash,created_at) VALUES (?,?,?,?,?)');
  const now = new Date().toISOString();
  db.exec('BEGIN IMMEDIATE');
  try {
    for (const [slug, role, title] of accounts) {
      const email = slug+'@tantsaha.test';
      if (db.prepare('SELECT id FROM users WHERE email=?').get(email)) continue;
      create.run(email, title+' (démo)', role, hashPassword(password), now);
    }
    db.exec('CREATE TABLE IF NOT EXISTS demo_seed (version INTEGER PRIMARY KEY)');
    if (!db.prepare('SELECT 1 FROM demo_seed WHERE version=1').get()) {
      const producer = db.prepare('INSERT INTO producers(name,parcel) VALUES (?,?)').run('Producteur démo','Parcelle démo').lastInsertRowid;
      const insertLot = db.prepare('INSERT INTO lots(producer_id,collected_on,collected_g,received_on,received_g,accepted_g,grade,note) VALUES (?,?,?,?,?,?,?,?)');
      const date = now.slice(0,10);
      const lotA = insertLot.run(producer,date,80000,date,78000,74000,'A','Écart de pesée et tri de démonstration').lastInsertRowid;
      const lotB = insertLot.run(producer,date,45000,date,45000,44000,'B','Tri de démonstration').lastInsertRowid;
      const batch = db.prepare('INSERT INTO batches(product,made_on,output_g) VALUES (?,?,?)').run('Purée de tomates (démo)',date,28000).lastInsertRowid;
      const input = db.prepare('INSERT INTO batch_inputs(batch_id,lot_id,input_g) VALUES (?,?,?)');
      input.run(batch,lotA,30000);
      input.run(batch,lotB,15000);
      db.exec('INSERT INTO demo_seed VALUES (1)');
    }
    if (!db.prepare('SELECT 1 FROM demo_seed WHERE version=10').get()) {
      require('./demo-business.cjs')(db,now);
      db.exec('INSERT INTO demo_seed VALUES (10)');
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
};

module.exports.access = {
  password,
  accounts: accounts.map(([slug, role, label]) => ({ email: slug + '@tantsaha.test', role, label })),
};
