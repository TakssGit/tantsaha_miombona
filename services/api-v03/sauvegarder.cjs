'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync, backup } = require('node:sqlite');

async function main() {
  if (!process.argv[2]) throw new Error('Usage : node services/api-v03/sauvegarder.cjs chemin-nouveau-fichier.sqlite');
  const source = path.join(process.env.TM_DATA_DIR || path.join(__dirname,'data'),'tantsaha_v03.sqlite');
  const destination = path.resolve(process.argv[2]);
  const db = new DatabaseSync(source,{readOnly:true});
  let ownsDestination = false;
  try {
    fs.closeSync(fs.openSync(destination,'wx',0o600));
    ownsDestination = true;
    await backup(db,destination);
    const snapshot = new DatabaseSync(destination,{readOnly:true});
    try {
      if (snapshot.prepare('PRAGMA quick_check').get().quick_check !== 'ok') throw new Error('Sauvegarde invalide');
    } finally { snapshot.close(); }
    console.log('Sauvegarde vérifiée : '+destination);
    try {
      const history = new DatabaseSync(source);
      try {
        history.exec('PRAGMA busy_timeout=3000');
        if (history.prepare("SELECT 1 FROM sqlite_master WHERE name='workspace_backups' AND type='table'").get()) {
          history.exec('INSERT INTO workspace_backups DEFAULT VALUES');
        }
      } finally { history.close(); }
    } catch {
      console.warn('Sauvegarde disponible. Son historique local n’a pas pu être mis à jour.');
    }
  } catch (error) {
    if (ownsDestination) fs.rmSync(destination,{force:true});
    throw error;
  } finally { db.close(); }
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
