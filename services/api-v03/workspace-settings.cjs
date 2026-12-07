'use strict';
const { InputError } = require('./read-json.cjs');
const fail = (code,message) => { throw new InputError(code,message); };
const roles = ['ADMIN','PRODUCTEUR','POINT_FOCAL','TRANSFORMATEUR','DISTRIBUTEUR','CONSOMMATEUR'];
const categories = ['varietes','categories','productions','unites','qualite','recoltes','collectes','transactions','paiements','regions','districts','communes','fokontany'];
const legalKeys = ['presentation','finalite','editeur','coordonnees','hebergement','cgu','confidentialite','donnees','cookies','propriete','responsabilites','disponibilite','reclamations'];
const defaultValues = {
  organization:'', slogan:'', description:'', logo:'', favicon:'', theme:'clair', accent:'#18583d',
  show_alerts:'oui', show_trend:'oui', page_size:'15', locale:'fr-MG', timezone:'Indian/Antananarivo',
  date_format:'court', currency:'MGA', session_minutes:'480'
};
function webUrl(value) {
  try { const url = new URL(value); return ['http:','https:'].includes(url.protocol) && !url.username && !url.password; }
  catch { return false; }
}

function setup(db, audit, info) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS workspace_settings(key TEXT PRIMARY KEY,value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS workspace_references(id INTEGER PRIMARY KEY AUTOINCREMENT,category TEXT NOT NULL,
      label TEXT NOT NULL,normalized TEXT NOT NULL,active INTEGER NOT NULL DEFAULT 1,UNIQUE(category,normalized));
    CREATE TABLE IF NOT EXISTS workspace_legal(id INTEGER PRIMARY KEY CHECK(id=1),draft TEXT NOT NULL,published TEXT,published_at TEXT);
    INSERT OR IGNORE INTO workspace_legal(id,draft) VALUES(1,'{}');
    CREATE TABLE IF NOT EXISTS account_suspensions(user_id INTEGER PRIMARY KEY REFERENCES users(id),created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE IF NOT EXISTS workspace_backups(id INTEGER PRIMARY KEY,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE IF NOT EXISTS workspace_errors(id INTEGER PRIMARY KEY,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
  `);
  const one = db.prepare('SELECT value FROM workspace_settings WHERE key=?');
  const publicValues = () => {
    const {session_minutes,...visible} = settings();
    return visible;
  };
  function settings() {
    return {...defaultValues,...Object.fromEntries(db.prepare('SELECT key,value FROM workspace_settings').all().map(row => [row.key,row.value]))};
  }
  const legalRow = db.prepare('SELECT draft,published,published_at FROM workspace_legal WHERE id=1');
  const disabled = db.prepare('SELECT 1 FROM account_suspensions WHERE user_id=?');
  function tx(fn) {
    db.exec('BEGIN IMMEDIATE');
    try { const result = fn(); db.exec('COMMIT'); return result; }
    catch (error) { db.exec('ROLLBACK'); throw error; }
  }
  function validate(key,value) {
    if (!Object.hasOwn(defaultValues,key) || typeof value !== 'string' || value.length > 800) fail(400,'Paramètre invalide.');
    const choices = {theme:['clair','sombre'],show_alerts:['oui','non'],show_trend:['oui','non'],
      locale:['fr-MG','fr-FR','en-GB'],timezone:['Indian/Antananarivo','UTC'],date_format:['court','long'],currency:['MGA']};
    const range = {page_size:[5,100],session_minutes:[15,1440]};
    if (choices[key] && !choices[key].includes(value)) fail(400,'Option invalide : '+key);
    if (range[key] && (!/^\d+$/.test(value) || Number(value)<range[key][0] || Number(value)>range[key][1])) fail(400,'Valeur hors limites : '+key);
    if (key==='accent' && !/^#[0-9a-fA-F]{6}$/.test(value)) fail(400,'Couleur invalide.');
    if (['logo','favicon'].includes(key) && value && !/^https:\/\//i.test(value)) fail(400,'L’image doit utiliser HTTPS.');
    if (['logo','favicon'].includes(key) && value && !webUrl(value)) fail(400,'Adresse d’image invalide.');
  }
  async function handle(req,res,path,respond,read,user) {
    const method=req.method, send=(value,status=200)=>{respond(res,status,value);return true;};
    if (path==='/api/public-workspace' && method==='GET') {
      const row = legalRow.get();
      return send({settings:publicValues(),legal:row.published ? JSON.parse(row.published) : null,publishedAt:row.published_at});
    }
    if (path==='/api/dashboard-summary' && method==='GET') {
      if (!user || user.role!=='ADMIN') fail(user?403:401,'Administrateur requis.');
      const query = new URL(req.url,'http://localhost').searchParams;
      const from=query.get('from')||'0000-01-01', to=query.get('to')||'9999-12-31';
      if (![from,to].every(date=>/^\d{4}-\d{2}-\d{2}$/.test(date)) || from>to) fail(400,'Période invalide.');
      return send({
        producers:db.prepare('SELECT COUNT(DISTINCT name) AS n FROM producers').get().n,
        parcels:db.prepare('SELECT COUNT(*) AS n FROM producers').get().n,
        collected:db.prepare('SELECT COALESCE(SUM(collected_g),0) AS n FROM lots WHERE collected_on BETWEEN ? AND ?').get(from,to).n,
        finished:db.prepare('SELECT COALESCE(SUM(output_g),0) AS n FROM batches WHERE made_on BETWEEN ? AND ?').get(from,to).n,
        sold:db.prepare(`SELECT COALESCE(SUM(l.quantity),0) AS n FROM sales_receipts r JOIN sales_order_lines l ON l.order_id=r.order_id
          WHERE date(r.created_at) BETWEEN ? AND ?`).get(from,to).n,
        revenue:db.prepare('SELECT COALESCE(SUM(amount),0) AS n FROM sales_receipts WHERE date(created_at) BETWEEN ? AND ?').get(from,to).n,
        trend:db.prepare(`SELECT substr(made_on,1,7) AS period,SUM(output_g) AS grams FROM batches WHERE made_on BETWEEN ? AND ?
          GROUP BY period ORDER BY period DESC LIMIT 12`).all(from,to).reverse(),
        audit:db.prepare('SELECT id,action,created_at FROM audit WHERE substr(created_at,1,10) BETWEEN ? AND ? ORDER BY id DESC LIMIT 12').all(from,to),
      });
    }
    if (!path.startsWith('/api/admin/workspace')) return false;
    if (!user || user.role!=='ADMIN') fail(user?403:401,'Administrateur requis.');
    const section = path.slice('/api/admin/workspace'.length);
    if (!section && method==='GET') {
      const row = legalRow.get();
      return send({
        settings:settings(), legal:JSON.parse(row.draft), publishedAt:row.published_at,
        references:db.prepare('SELECT id,category,label,active FROM workspace_references ORDER BY category,label').all(),
        users:db.prepare(`SELECT u.id,u.name,u.email,u.role,CASE WHEN s.user_id IS NULL THEN 1 ELSE 0 END AS active
          FROM users u LEFT JOIN account_suspensions s ON u.id=s.user_id ORDER BY u.name,u.id`).all(),
        technical:{...info, sqlite:db.prepare('SELECT sqlite_version() AS version').get().version,
          audit:db.prepare('SELECT id,action,created_at FROM audit ORDER BY id DESC LIMIT 30').all(),
          backups:db.prepare('SELECT id,created_at FROM workspace_backups ORDER BY id DESC LIMIT 30').all(),
          errors:db.prepare('SELECT id,created_at FROM workspace_errors ORDER BY id DESC LIMIT 30').all()}
      });
    }
    if (section==='/preferences' && method==='PUT') {
      const body=await read(req), updates=Object.entries(body);
      if (!updates.length) fail(400,'Aucun paramètre à enregistrer.');
      for (const [key,value] of updates) validate(key,value);
      const upsert=db.prepare('INSERT INTO workspace_settings VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value');
      tx(()=>{for(const [key,value] of updates) upsert.run(key,value.trim()); audit(user.id,'workspace.preferences');});
      return send({ok:true});
    }
    if (section==='/legal' && method==='PUT') {
      const {sections,publish}=await read(req);
      if (!sections || typeof sections!=='object' || Array.isArray(sections) || typeof publish!=='boolean' ||
          Object.entries(sections).some(([key,value])=>!legalKeys.includes(key) || typeof value!=='string' || value.length>1000)) fail(400,'Contenu invalide.');
      const normalized=Object.fromEntries(legalKeys.map(key=>[key,(sections[key]??'').trim()]));
      if (publish && legalKeys.some(key=>!normalized[key])) fail(400,'Renseignez toutes les rubriques et faites valider le texte avant publication.');
      const draft=JSON.stringify(normalized);
      tx(()=>{
        if(publish) db.prepare('UPDATE workspace_legal SET draft=?,published=?,published_at=? WHERE id=1').run(draft,draft,new Date().toISOString());
        else db.prepare('UPDATE workspace_legal SET draft=? WHERE id=1').run(draft);
        audit(user.id,publish?'workspace.legal.publish':'workspace.legal.draft');
      });
      return send({ok:true});
    }
    if (section==='/legal/unpublish' && method==='POST') {
      tx(()=>{db.prepare('UPDATE workspace_legal SET published=NULL,published_at=NULL WHERE id=1').run();audit(user.id,'workspace.legal.unpublish');});
      return send({ok:true});
    }
    const ref=/^\/references(?:\/([1-9]\d*))?$/.exec(section);
    if (ref && ((!ref[1] && method==='POST') || (ref[1] && method==='PUT'))) {
      const {category,label,active}=await read(req);
      const clean=typeof label==='string'?label.trim().replace(/\s+/g,' '):'';
      if (!categories.includes(category) || !clean || clean.length>120 || typeof active!=='boolean') fail(400,'Référence invalide.');
      const normalized=clean.normalize('NFKC').toLocaleLowerCase('fr');
      const id=Number(ref[1]);
      tx(()=>{
        const duplicate=db.prepare('SELECT id FROM workspace_references WHERE category=? AND normalized=?').get(category,normalized);
        if(!duplicate || duplicate.id===id) {
          if (ref[1]) {
            if (!db.prepare('UPDATE workspace_references SET label=?,normalized=?,active=? WHERE id=? AND category=?').run(clean,normalized,Number(active),id,category).changes) fail(404,'Référence introuvable.');
          } else db.prepare('INSERT INTO workspace_references(category,label,normalized,active) VALUES(?,?,?,?)').run(category,clean,normalized,Number(active));
          audit(user.id,'workspace.reference');
        } else fail(409,'Cette référence existe déjà.');
      });
      return send({ok:true},ref[1]?200:201);
    }
    const account=/^\/users\/([1-9]\d*)$/.exec(section);
    if (account && method==='PUT') {
      const id=Number(account[1]), {role,active}=await read(req);
      if (!roles.includes(role) || typeof active!=='boolean') fail(400,'Profil invalide.');
      tx(()=>{
        const target=db.prepare('SELECT role FROM users WHERE id=?').get(id);
        if (!target) fail(404,'Compte introuvable.');
        if (id===user.id) fail(409,'Votre propre statut et rôle ne sont pas modifiables ici.');
        db.prepare('UPDATE users SET role=? WHERE id=?').run(role,id);
        if (active) db.prepare('DELETE FROM account_suspensions WHERE user_id=?').run(id);
        else db.prepare('INSERT OR IGNORE INTO account_suspensions(user_id) VALUES(?)').run(id);
        db.prepare('DELETE FROM sessions WHERE user_id=?').run(id);
        audit(user.id,'workspace.account:'+id+':'+role+':'+(active?'active':'suspended'));
      });
      return send({ok:true});
    }
    fail(404,'Action introuvable.');
  }
  return {handle,isSuspended:id=>Boolean(disabled.get(id)),sessionSeconds:()=>Number(one.get('session_minutes')?.value ?? 480)*60,
    recordError:()=>db.exec(`INSERT INTO workspace_errors DEFAULT VALUES; DELETE FROM workspace_errors WHERE id <= (SELECT MAX(id)-100 FROM workspace_errors)`)};
}

module.exports = { setup, webUrl };
