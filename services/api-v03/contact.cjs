'use strict';

const { InputError } = require('./read-json.cjs');
const subjects = new Set(["Demande d'information", "Adhésion producteur", "Partenariat distribution", "Catalogue produits"]);

function setup(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS contact_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    request_key TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'NOUVEAU' CHECK(status IN ('NOUVEAU','TRAITE')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`);
  return async function handle(req,res,path,respond,readBody,user,audit,rateLimited) {
    if (path === '/api/contact' && req.method === 'POST') {
      if (rateLimited('contact:'+req.socket.remoteAddress)) throw new InputError(429,'Réessayez dans une minute.');
      const body = await readBody(req);
      const {key,subject} = body;
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const message = typeof body.message === 'string' ? body.message.trim() : '';
      if (typeof key !== 'string' || !/^[\w-]{12,80}$/.test(key) || !subjects.has(subject) ||
          name.length < 2 || name.length > 120 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
          message.length < 10 || message.length > 2000) {
        throw new InputError(400,'Vérifiez vos coordonnées, l’objet et le message (10 à 2 000 caractères).');
      }
      const result = db.prepare(`INSERT INTO contact_requests(request_key,name,email,subject,message)
        VALUES(?,?,?,?,?) ON CONFLICT(request_key) DO NOTHING`).run(key,name,email,subject,message);
      respond(res,result.changes ? 201 : 200,{ok:true});
      return true;
    }
    if (!path.startsWith('/api/admin/contact')) return false;
    if (!user) throw new InputError(401,'Connexion requise.');
    if (user.role !== 'ADMIN') throw new InputError(403,'Administrateur requis.');
    if (path === '/api/admin/contact' && req.method === 'GET') {
      respond(res,200,{requests:db.prepare(`SELECT id,name,email,subject,message,status,created_at
        FROM contact_requests ORDER BY status,id DESC LIMIT 200`).all()});
      return true;
    }
    const match = /^\/api\/admin\/contact\/([1-9]\d*)$/.exec(path);
    if (!match || req.method !== 'PUT') throw new InputError(404,'Action introuvable.');
    const id = Number(match[1]);
    const {status} = await readBody(req);
    if (!['NOUVEAU','TRAITE'].includes(status) || !Number.isSafeInteger(id)) throw new InputError(400,'Statut invalide.');
    db.exec('BEGIN IMMEDIATE');
    try {
      if (!db.prepare('UPDATE contact_requests SET status=? WHERE id=?').run(status,id).changes) {
        throw new InputError(404,'Demande introuvable.');
      }
      audit(user.id,'contact.status:'+id+':'+status);
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
    respond(res,200,{ok:true});
    return true;
  };
}

module.exports = { setup };
