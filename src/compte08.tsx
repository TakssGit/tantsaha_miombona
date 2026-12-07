import { apiBase } from './api-base';
import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, Mail, UserPlus, ShieldCheck, Send, LogOut, CircleAlert, UserRound } from 'lucide-react';
import './compte08.css';

const ENDPOINT=apiBase;
type Profile={id:number;name:string;email:string;role:string;expires_at?:number};
type Inquiry={id:number;message:string;status:string;created_at:string};
const sessionKey = 'tantsaha.session';
type Session = { token: string; user: Profile };

function restoreSession(): Session | null {
  try {
    return JSON.parse(sessionStorage.getItem(sessionKey) ?? 'null');
  } catch {
    return null;
  }
}

const restoredSession = restoreSession();
let sessionToken: string | null = restoredSession?.token ?? null;
let sessionUser: Profile | null = restoredSession?.user ?? null;

function setSession(session: Session | null) {
  sessionToken = session?.token ?? null;
  sessionUser = session?.user ?? null;
  try {
    if (session) sessionStorage.setItem(sessionKey, JSON.stringify(session));
    else sessionStorage.removeItem(sessionKey);
  } catch {
    // La session reste disponible en mémoire si le navigateur bloque le stockage.
  }
}
async function request<T>(url:string, method='GET', body?:unknown):Promise<T>{
 const response=await fetch(ENDPOINT+url,{method,headers:{...(body?{'Content-Type':'application/json'}:{}),...(sessionToken?{'Authorization':'Bearer '+sessionToken}:{})},body:body?JSON.stringify(body):undefined});
 const data=await response.json().catch(()=>({error:'Réponse invalide du service'}));
 if(!response.ok)throw Error(typeof data.error==='string'?data.error:'Le service est momentanément indisponible');
 return data as T;
}
function ErrorMessage({message}:{message:string}){return message?<p className="tm-error" role="alert"><CircleAlert size={17}/>{message}</p>:null}
function Frame({title,intro,children}:{title:string;intro:string;children:React.ReactNode}){return <main className="tm-auth-wrap"><section className="tm-auth-card"><div className="tm-top"><ShieldCheck size={30}/><span>Compte membre • Tantsaha Miombona</span></div><h1>{title}</h1><p>{intro}</p>{children}<p className="tm-help">Service local de validation. Les commandes et les paiements sont prévus après le pilote. <Link to="/?contact=1">Contacter l’équipe</Link></p></section></main>}
type DemoAccess = {
  password: string;
  accounts: { email: string; role: string; label: string }[];
};

function DemoAccounts({ select }: { select: (email: string, password: string) => void }) {
  const [access, setAccess] = useState<DemoAccess | null>(null);
  useEffect(() => {
    let active = true;
    async function load() {
      const health = await request<{ demo?: boolean }>('/api/health');
      if (!health.demo || !active) return;
      const accounts = await request<DemoAccess>('/api/demo-access');
      if (active) setAccess(accounts);
    }
    void load().catch(() => {});
    return () => { active = false; };
  }, []);

  if (!access) return null;
  return (
    <details className="tm-demo-accounts" open>
      <summary>Accès de démonstration</summary>
      <p>Choisissez un profil pour remplir le formulaire, puis cliquez sur « Me connecter ».</p>
      <p>Mot de passe commun <code>{access.password}</code></p>
      <ul>
        {access.accounts.map((account) => (
          <li key={account.email}>
            <button type="button" onClick={() => select(account.email, access.password)}>
              <strong>{account.role === 'ADMIN' ? 'Administrateur' : account.label}</strong>
              <span>{account.email}</span>
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}

const previewProfiles = [
  { label:'Administrateur', route:'/dashboard', destination:'Tableau de bord de démonstration' },
  { label:'Producteur', route:'/a-propos', destination:'Présentation de la filière' },
  { label:'Point focal', route:'/a-propos', destination:'Présentation de la filière' },
  { label:'Transformateur', route:'/a-propos', destination:'Présentation de la filière' },
  { label:'Distributeur', route:'/catalogue', destination:'Catalogue de démonstration' },
  { label:'Consommateur', route:'/catalogue', destination:'Catalogue de démonstration' },
];

function PublicDemoLogin() {
  return <Frame title="Connexion membre" intro="Aperçu public. Choisissez un profil de démonstration pour explorer la plateforme.">
    <details className="tm-demo-accounts" open>
      <summary>Accès de démonstration</summary>
      <p>Navigation libre en lecture seule. Les espaces membres authentifiés et les saisies sont disponibles dans l’application locale.</p>
      <ul>{previewProfiles.map(profile=><li key={profile.label}>
        <Link className="btn outline" to={profile.route}>
          <span><strong>{profile.label}</strong><br/>{profile.destination}</span>
        </Link>
      </li>)}</ul>
    </details>
  </Frame>;
}

export function V03Login({ preview = false }: { preview?: boolean } = {}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const result = await request<{ token: string; user: Profile }>('/api/login', 'POST', { email, password });
      setSession(result);
      setPassword('');
      navigate(result.user.role === 'ADMIN' ? '/dashboard' : '/mon-espace');
    } catch (ex) {
      setError((ex as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (preview) return <PublicDemoLogin />;

  return (
    <Frame title="Connexion membre" intro="Utilisez les identifiants de votre compte local.">
      <form className="tm-form" onSubmit={submit}>
        <label>Adresse e-mail<input type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" /></label>
        <label>Mot de passe<input type="password" value={password} onChange={e => setPassword(e.target.value)} required autoComplete="current-password" /></label>
        <ErrorMessage message={error} />
        <button disabled={busy} type="submit"><Lock size={17} />{busy ? 'Connexion en cours…' : 'Me connecter'}</button>
      </form>
      <DemoAccounts select={(selectedEmail, selectedPassword) => {
        setEmail(selectedEmail);
        setPassword(selectedPassword);
        setError('');
      }} />
      <div className="tm-actions">
        <Link to="/inscription"><UserPlus size={17} />Créer un compte</Link>
        <Link to="/dashboard">Ouvrir le tableau de bord</Link>
      </div>
    </Frame>
  );
}
export function V03Register(){const [form,setForm]=useState({name:'',email:'',password:'',role:'PRODUCTEUR'});const [busy,setBusy]=useState(false);const [error,setError]=useState('');const [done,setDone]=useState(false);async function submit(e:FormEvent){e.preventDefault();setBusy(true);setError('');try{await request('/api/register','POST',form);setDone(true);setForm(v=>({...v,password:''}));}catch(ex){setError((ex as Error).message)}finally{setBusy(false)}}return <Frame title="Créer mon compte" intro="L'inscription crée un compte local. L'approbation métier doit ensuite être effectuée par un responsable habilité.">{done?<div className="tm-success"><ShieldCheck/>Compte enregistré. <Link to="/connexion">Accéder à la connexion</Link></div>:<form className="tm-form" onSubmit={submit}><label>Nom complet<input minLength={2} maxLength={120} value={form.name} onChange={e=>setForm(v=>({...v,name:e.target.value}))} required/></label><label>Adresse e-mail<input type="email" value={form.email} onChange={e=>setForm(v=>({...v,email:e.target.value}))} required autoComplete="email"/></label><label>Profil<select value={form.role} onChange={e=>setForm(v=>({...v,role:e.target.value}))}>{[['PRODUCTEUR','Producteur'],['POINT_FOCAL','Point focal'],['DISTRIBUTEUR','Distributeur'],['CONSOMMATEUR','Consommateur']].map(([v,l])=><option value={v} key={v}>{l}</option>)}</select></label><label>Mot de passe (12 caractères minimum)<input minLength={12} maxLength={128} type="password" value={form.password} onChange={e=>setForm(v=>({...v,password:e.target.value}))} required autoComplete="new-password"/></label><ErrorMessage message={error}/><button type="submit" disabled={busy}><UserPlus size={17}/>{busy?'Création en cours…':'Créer mon compte'}</button></form>}<div className="tm-actions"><Link to="/connexion">Déjà membre ? Se connecter</Link></div></Frame>}
export function V03Account(){const [profile,setProfile]=useState<Profile|null>(sessionUser);const [inquiries,setInquiries]=useState<Inquiry[]>([]);const [message,setMessage]=useState('');const [error,setError]=useState('');const [notice,setNotice]=useState('');const [busy,setBusy]=useState(false);const navigate=useNavigate();async function refresh(){try{const [me,history]=await Promise.all([request<{user:Profile}>('/api/me'),request<{inquiries:Inquiry[]}>('/api/inquiries')]);setProfile(me.user);setInquiries(history.inquiries);setError('')}catch(ex){setError((ex as Error).message)}}useEffect(()=>{if(sessionToken)void refresh();},[]);async function submit(e:FormEvent){e.preventDefault();setBusy(true);setError('');setNotice('');try{await request('/api/inquiries','POST',{message});setMessage('');setNotice('Votre demande a été enregistrée.');await refresh()}catch(ex){setError((ex as Error).message)}finally{setBusy(false)}}async function logout(){try{if(sessionToken)await request('/api/logout','POST')}catch{}setSession(null);navigate('/connexion')}return <Frame title="Mon espace membre" intro="Profil, demandes et historique réellement enregistrés dans le service local.">{!sessionToken?<div className="tm-warning"><Lock size={18}/>Vous devez vous connecter. <Link to="/connexion">Connexion</Link></div>:<><div className="tm-profile"><UserRound size={25}/><div><strong>{profile?.name||'Compte membre'}</strong><span>{profile?.email} · {profile?.role}</span></div><button type="button" onClick={()=>void logout()} className="tm-secondary"><LogOut size={17}/>Déconnexion</button></div><div className="tm-warning"><ShieldCheck size={18}/>Les demandes sont enregistrées, mais aucun accès aux opérations financières ou de stock n'est encore autorisé.</div><p><Link to="/dashboard">Ouvrir le tableau de bord</Link></p>{profile && ['ADMIN','DISTRIBUTEUR','CONSOMMATEUR'].includes(profile.role) && <p><Link to="/commerce">Commandes et ventes</Link></p>}<h2>Envoyer une demande</h2><form className="tm-form" onSubmit={submit}><label>Votre message<textarea minLength={10} maxLength={2000} rows={4} required value={message} onChange={e=>setMessage(e.target.value)} placeholder="Indiquez votre activité et l'objet de votre demande…"/></label><ErrorMessage message={error}/>{notice&&<p className="tm-success">{notice}</p>}<button type="submit" disabled={busy}><Send size={17}/>Envoyer la demande</button></form><h2>Historique de mes demandes</h2><div className="tm-history">{inquiries.length?inquiries.map(item=><article key={item.id}><b>Demande #{item.id}</b><span>{new Date(item.created_at).toLocaleDateString('fr-FR')} · {item.status}</span><p>{item.message}</p></article>):<p>Vous n'avez encore envoyé aucune demande.</p>}</div></>}</Frame>}
export function V03ApiStatus(){const [status,setStatus]=useState('Vérification…');useEffect(()=>{request<{status:string}>('/api/health').then(d=>setStatus(d.status==='ok'?'Service local disponible':'État inconnu')).catch(()=>setStatus('Service indisponible : lancer le backend sur 4304'))},[]);return <span className="tm-api-status"><Mail size={14}/>{status}</span>}

export function getV03SessionToken():string|null{return sessionToken;}
