import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { businessRequest } from './business';
import { DocumentPreview, ReportRegister } from './reports';
import { refreshWorkspace, useWorkspace, workspaceDate } from './workspace-context';

const groups={
  Général:{organization:'Organisation',slogan:'Slogan',description:'Description',logo:'Logo (URL HTTPS)',favicon:'Favicon personnalisé (URL HTTPS)',locale:'Format numérique',timezone:'Fuseau horaire',date_format:'Format de date',currency:'Devise des rapports',page_size:'Lignes par page'},
  Affichage:{theme:'Thème de pilotage',accent:'Couleur des indicateurs',show_trend:'Afficher l’évolution de la production'},
  Notifications:{show_alerts:'Afficher les alertes de réception'},
  Utilisateurs:{session_minutes:'Durée des nouvelles sessions (minutes)'},
};
const options:Record<string,string[]>={theme:['clair','sombre'],show_trend:['oui','non'],show_alerts:['oui','non'],
  locale:['fr-MG','fr-FR','en-GB'],timezone:['Indian/Antananarivo','UTC'],date_format:['court','long'],currency:['MGA']};
const identityLabels={site_name:'Nom de la plateforme',contact_address:'Adresse',contact_phone:'Téléphone',contact_email:'E-mail',
  web:'Site web',public_message:'Message du catalogue',facebook:'Facebook',whatsapp:'WhatsApp',youtube:'YouTube',instagram:'Instagram',linkedin:'LinkedIn',tiktok:'TikTok'};
const labels:Record<string,string>={varietes:'Variétés de tomates',categories:'Catégories de produits',productions:'Types de production',
  unites:'Unités de mesure',qualite:'Catégories de qualité',recoltes:'Types de récolte',collectes:'Types de collecte',
  transactions:'Types de transaction',paiements:'Modes de paiement',regions:'Régions',districts:'Districts',communes:'Communes',fokontany:'Fokontany'};
const legal:Record<string,string>={presentation:'Présentation de la plateforme',finalite:'Objet et finalité',editeur:'Éditeur et responsable de publication',
  coordonnees:'Coordonnées de contact',hebergement:'Hébergement et informations techniques',cgu:'Conditions générales d’utilisation',
  confidentialite:'Politique de confidentialité',donnees:'Protection des données personnelles',cookies:'Cookies et traceurs',
  propriete:'Propriété intellectuelle',responsabilites:'Responsabilités et limites',disponibilite:'Modification et disponibilité',reclamations:'Contact et réclamations'};
const roles=['ADMIN','PRODUCTEUR','POINT_FOCAL','TRANSFORMATEUR','DISTRIBUTEUR','CONSOMMATEUR'];
type Ref={id:number;category:string;label:string;active:number};
type Account={id:number;name:string;email:string;role:string;active:number};
type Activity={id:number;action:string;created_at:string};
type AdminState={settings:Record<string,string>;legal:Record<string,string>;publishedAt:string|null;references:Ref[];users:Account[];
  technical:{version:string;demo:boolean;node:string;sqlite:string;audit:Activity[];backups:{id:number;created_at:string}[];errors:{id:number;created_at:string}[]}};
type Tab=keyof typeof groups|'Référentiels'|'Technique'|'Mentions légales';

export function WorkspaceSettings() {
  const [tab,setTab]=useState<Tab>('Général'),[data,setData]=useState<AdminState>(),[identity,setIdentity]=useState<Record<string,string>>({});
  const [error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
  const [id,setId]=useState(''),[lookup,setLookup]=useState(''),[refCategory,setRefCategory]=useState('varietes'),[refEdit,setRefEdit]=useState<Ref|null>(null);
  const lock=useRef(false), workspace=useWorkspace();
  async function load() {
    const [response,publicIdentity]=await Promise.all([businessRequest<AdminState>('admin/workspace'),businessRequest<{settings:Record<string,string>}>('admin/site-settings')]);
    setData(response);setIdentity(publicIdentity.settings);
  }
  useEffect(()=>{void load().catch(e=>setError(e.message));},[]);
  async function change(path:string,method:string,body?:object,message='Paramètres enregistrés.') {
    if(lock.current)return;
    lock.current=true;setBusy(true);setError('');setNotice('');
    try {
      await businessRequest(path,method,body);
      setNotice(message);setRefEdit(null);refreshWorkspace();await load();
    } catch(e) {setError((e as Error).message);}
    finally {lock.current=false;setBusy(false);}
  }
  function formValues(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    return Object.fromEntries(new FormData(event.currentTarget)) as Record<string,string>;
  }
  async function exportPublic() {
    setError('');
    try {
      const [snapshot,publicIdentity]=await Promise.all([
        businessRequest<{settings:Record<string,string>;legal:Record<string,string>|null;publishedAt:string|null}>('public-workspace','GET',undefined,false),
        businessRequest<{settings:Record<string,string>}>('public-settings','GET',undefined,false)
      ]);
      const url=URL.createObjectURL(new Blob([JSON.stringify({...snapshot,identity:publicIdentity.settings},null,2)],{type:'application/json'}));
      const anchor=document.createElement('a');
      anchor.href=url;anchor.download='workspace-public.json';anchor.click();
      window.setTimeout(()=>URL.revokeObjectURL(url),1000);
      setNotice('Export public téléchargé. Vérifiez son contenu avant publication sur GitHub Pages.');
    } catch(e) {setError((e as Error).message);}
  }
  const account=data?.users.find(user=>String(user.id)===id);
  const visibleRefs=data?.references.filter(ref=>ref.category===refCategory && ref.label.toLocaleLowerCase('fr').includes(lookup.toLocaleLowerCase('fr')))??[];
  return <section className="wrap section tm-workspace k08wrap">
    <div className="business-heading"><h1>Paramètres</h1><Link className="btn outline" to="/dashboard">Tableau de bord</Link></div>
    {error && <p role="alert" className="business-error">{error}</p>}
    {notice && <p role="status" className="business-status">{notice}</p>}
    {!data && (error ? <Link to="/connexion">Se connecter</Link> : <p role="status">Chargement des paramètres…</p>)}
    {data && <>
      <nav className="tm-tabs" aria-label="Catégories de paramètres">{(['Général','Utilisateurs','Référentiels','Affichage','Notifications','Technique','Mentions légales'] as Tab[]).map(item=>
        <button key={item} type="button" aria-pressed={tab===item} onClick={()=>{setTab(item);setError('');setNotice('');}}>{item}</button>)}</nav>
      {tab in groups && <form key={tab} className="business-card business-form" onSubmit={event=>void change('admin/workspace/preferences','PUT',formValues(event))}>
        <h2>{tab==='Général'?'Organisation et formats':tab==='Utilisateurs'?'Politique de session':tab}</h2>
        {tab==='Général' && <p>Interface en français. Le format numérique et la date s’appliquent aux nouveaux rapports et indicateurs.</p>}
        {tab==='Notifications' && <p>Préférences des alertes affichées dans le tableau de bord local.</p>}
        {Object.entries(groups[tab as keyof typeof groups]).map(([key,label])=><label key={key}>{label}
          {options[key]?<select name={key} defaultValue={data.settings[key]}>{options[key].map(value=><option key={value}>{value}</option>)}</select>:
            <input name={key} defaultValue={data.settings[key]} maxLength={800} type={key==='accent'?'color':(key==='logo'||key==='favicon')?'url':key==='page_size'||key==='session_minutes'?'number':'text'}
              min={key==='page_size'?5:key==='session_minutes'?15:undefined} max={key==='page_size'?100:key==='session_minutes'?1440:undefined}/>}
        </label>)}
        <div className="business-actions"><button type="submit" className="btn primary" disabled={busy}>{busy?'Enregistrement…':'Enregistrer'}</button></div>
      </form>}
      {tab==='Général' && <>
        <form className="business-card business-form" onSubmit={event=>void change('admin/site-settings','PUT',{settings:formValues(event)})}>
          <h2>Identité, coordonnées et liens publics</h2>
          {Object.entries(identityLabels).map(([name,label])=><label key={name}>{label}<input name={name} defaultValue={identity[name]||''}
            type={name==='contact_email'?'email':Object.keys(identityLabels).indexOf(name)>=4 && name!=='public_message'?'url':'text'} maxLength={1000}/></label>)}
          <div className="business-actions"><button type="submit" className="btn primary" disabled={busy}>Enregistrer l’identité</button></div>
        </form>
        <div className="business-actions"><Link to="/admin-parametres">Ouvrir la publication du catalogue</Link><button type="button" onClick={()=>void exportPublic()}>Exporter la configuration publique pour Pages</button></div>
      </>}
      {tab==='Utilisateurs' && <section className="business-card">
        <h2>Rôles et état des comptes</h2>
        <p>Administration · tous les modules. Distribution et consommation · commandes propres. Production, coordination et transformation · espace membre. Le rôle détermine les autorisations côté serveur.</p>
        <label>Rechercher un compte<input type="search" value={lookup} onChange={e=>setLookup(e.target.value)}/></label>
        <label>Compte à gérer<select value={id} onChange={e=>setId(e.target.value)}><option value="">Choisir</option>
          {data.users.filter(user=>(user.name+' '+user.email).toLocaleLowerCase('fr').includes(lookup.toLocaleLowerCase('fr'))).map(user=>
            <option key={user.id} value={user.id}>{user.name} · {user.email}</option>)}</select></label>
        {account && <form key={account.id+':'+account.role+':'+account.active} className="business-form" onSubmit={event=>{
          const values=formValues(event);
          if(window.confirm('Modifier ce compte et révoquer ses sessions ?')) void change('admin/workspace/users/'+account.id,'PUT',{role:values.role,active:values.status==='actif'});
        }}>
          <label>Rôle<select name="role" defaultValue={account.role}>{roles.map(role=><option key={role}>{role}</option>)}</select></label>
          <label>État<select name="status" defaultValue={account.active?'actif':'suspendu'}><option>actif</option><option>suspendu</option></select></label>
          <button className="btn primary" type="submit" disabled={busy}>Enregistrer le compte</button>
        </form>}
      </section>}
      {tab==='Référentiels' && <section className="business-card">
        <h2>Référentiels métier</h2><p>Les listes sont conservées pour le paramétrage. Les catégories de qualité, unités et statuts du flux opérationnel gardent leurs règles en vigueur.</p>
        <label>Catégorie<select value={refCategory} onChange={e=>{setRefCategory(e.target.value);setRefEdit(null);}}>
          {Object.entries(labels).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
        <label>Rechercher<input type="search" value={lookup} onChange={e=>setLookup(e.target.value)} /></label>
        <form key={refCategory+':'+(refEdit?.id??'new')} className="business-form" onSubmit={event=>{
          const values=formValues(event);
          void change('admin/workspace/references'+(refEdit?'/'+refEdit.id:''),refEdit?'PUT':'POST',{category:refCategory,label:values.label,active:refEdit?Boolean(refEdit.active):true});
        }}>
          <label>Libellé<input name="label" required maxLength={120} defaultValue={refEdit?.label??''}/></label>
          <button type="submit" className="btn primary" disabled={busy}>{refEdit?'Modifier le libellé':'Ajouter une référence'}</button>
        </form>
        {!visibleRefs.length && <p>Aucune référence.</p>}
        <ul>{visibleRefs.map(ref=><li key={ref.id}>{ref.label} · {ref.active?'Active':'Archivée'}{' '}
          <button type="button" disabled={busy} onClick={()=>setRefEdit(ref)}>Modifier</button>{' '}
          <button type="button" disabled={busy} onClick={()=>{
            if(window.confirm(ref.active?'Archiver cette référence ?':'Réactiver cette référence ?')) void change('admin/workspace/references/'+ref.id,'PUT',{category:ref.category,label:ref.label,active:!ref.active});
          }}>{ref.active?'Archiver':'Réactiver'}</button></li>)}</ul>
      </section>}
      {tab==='Technique' && <>
        <section className="business-card"><h2>Services</h2><p>Application {data.technical.version} · Node {data.technical.node} · SQLite {data.technical.sqlite} connecté</p>
          <p>{data.technical.demo?'Base de démonstration':'Base d’exploitation locale'}</p>
          <p>Sauvegarde et restauration sur l’hôte avec <code>services/api-v03/sauvegarder.cjs</code>. Voir le guide fourni avec le projet.</p>
          <button disabled={busy} type="button" onClick={()=>{void load().then(()=>setNotice('État actualisé.')).catch(e=>setError(e.message));}}>Actualiser</button>
        </section>
        <ReportRegister title="Journal d’activité" columns={['Référence','Action','Date UTC']} rows={data.technical.audit.map(row=>[row.id,row.action,row.created_at])}/>
        <ReportRegister title="Sauvegardes enregistrées" columns={['Référence','Date UTC']} rows={data.technical.backups.map(row=>[row.id,row.created_at])}/>
        <ReportRegister title="Erreurs internes récentes" columns={['Référence','Date UTC']} rows={data.technical.errors.map(row=>[row.id,row.created_at])}/>
      </>}
      {tab==='Mentions légales' && <form className="business-card business-form" onSubmit={event=>{
        const publish=(event.nativeEvent as SubmitEvent).submitter?.getAttribute('value')==='publish';
        const sections=formValues(event);
        if(!publish || window.confirm('Confirmez-vous que tous les textes ont été validés pour publication ?')) void change('admin/workspace/legal','PUT',{sections,publish});
      }}>
        <h2>Mentions légales</h2>
        <p>{data.publishedAt?'Publication du '+workspaceDate(workspace,new Date(data.publishedAt)):'Aucun texte publié. Renseignez les rubriques et faites-les valider avant de publier.'}</p>
        {Object.entries(legal).map(([key,label])=><label key={key}>{label}<textarea name={key} maxLength={1000} defaultValue={data.legal[key]||''}/></label>)}
        <div className="business-actions"><button disabled={busy} type="submit" value="draft">Enregistrer le brouillon</button>
          <button disabled={busy} type="submit" className="btn primary" value="publish">Publier le texte validé</button>
          {data.publishedAt && <button type="button" disabled={busy} onClick={()=>{if(window.confirm('Retirer les mentions publiées ?'))void change('admin/workspace/legal/unpublish','POST');}}>Retirer la publication</button>}
          <Link to="/mentions-legales">Voir la page publique</Link>
        </div>
      </form>}
    </>}
  </section>;
}

export function LegalPage() {
  const workspace=useWorkspace(), [open,setOpen]=useState(false);
  const contents=workspace.legal;
  function sections(print=false) {
    return Object.entries(legal).map(([key,title],index)=><article id={print?undefined:'legal-'+key} key={key} className="business-card">
      <h2>{index+1}. {title}</h2><p>{contents?.[key]||'Rubrique en attente de publication.'}</p>
    </article>);
  }
  return <section className="wrap section tm-workspace tm-legal">
    <div className="business-heading"><h1>Mentions légales</h1><button type="button" onClick={()=>setOpen(true)}>Aperçu avant impression / PDF</button></div>
    <p>{workspace.publishedAt?'Dernière mise à jour · '+workspaceDate(workspace,new Date(workspace.publishedAt)):'Les informations institutionnelles et juridiques sont en attente de validation par l’éditeur.'}</p>
    <nav aria-label="Rubriques légales"><ol>{Object.entries(legal).map(([key,title])=><li key={key}>
      <button type="button" onClick={()=>document.getElementById('legal-'+key)?.scrollIntoView({block:'start'})}>{title}</button>
    </li>)}</ol></nav>
    {sections()}
    {open && <DocumentPreview title="Mentions légales" close={()=>setOpen(false)}>
      <p>{workspace.publishedAt?'Dernière mise à jour · '+workspaceDate(workspace,new Date(workspace.publishedAt)):'En attente de publication'}</p>{sections(true)}
    </DocumentPreview>}
  </section>;
}
