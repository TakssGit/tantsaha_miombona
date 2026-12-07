import { useEffect, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { getV03SessionToken } from './compte08';
import { apiBase } from './api-base';
import { Boxes, ClipboardCheck, Factory, Gauge, LayoutDashboard, PackageCheck, Scale, Truck, Users, TriangleAlert } from 'lucide-react';
import './operations.css';
import { DashboardSummary } from './dashboard-summary';
import { ReportRegister } from './reports';
import { useWorkspace } from './workspace-context';

type Producer = { id:number; name:string; parcel:string };
type Lot = { id:number; producer_id:number; producer:string; collected_on:string; collected_g:number; received_on:string|null; received_g:number|null; accepted_g:number|null; available_g:number|null; grade:string|null; note:string|null };
type Input = { id:number; product:string; made_on:string; output_g:number; lot_id:number; input_g:number };
type State = { producers:Producer[]; lots:Lot[]; batches:Input[] };

const kg = (g:number|null) => g===null ? '—' : (g/1000).toLocaleString('fr-FR')+' kg';
const percent = (n:number,d:number) => d ? (100*n/d).toLocaleString('fr-FR',{maximumFractionDigits:1})+' %' : '—';
const panels = ['Tableau de bord','Producteurs','Collecte','Réception et qualité','Transformation','Produits finis'];
const panelIcons = [LayoutDashboard, Users, Truck, ClipboardCheck, Factory, Boxes];
const metricIcons = [Users, Boxes, Scale, PackageCheck, TriangleAlert, Gauge];

async function request(path:string, data?:unknown, method=data?'POST':'GET') {
  const response=await fetch(apiBase+'/api/operations/'+path,{
    method,
    headers: { Authorization:'Bearer '+getV03SessionToken(), ...(data ? {'Content-Type':'application/json'} : {}) },
    body:data ? JSON.stringify(data) : undefined
  });
  const result=await response.json();
  if(!response.ok) throw new Error(result.error || 'Service indisponible');
  return result;
}

function Field({name,label,type='text',required=true,defaultValue}:{name:string;label:string;type?:string;required?:boolean;defaultValue?:string|number}) {
  return <label>{label}<input name={name} type={type} required={required} defaultValue={defaultValue} {...(type==='number' ? {min:0,max:1000000,step:0.001} : {})}/></label>;
}

function Table({headers,children}:{headers:string[];children:ReactNode}) {
  return <div className="ops-table" tabIndex={0} role="region" aria-label={headers.join(", ")}><table><thead><tr>{headers.map(h=><th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;
}

const sampleDate = '2026-12-07';
const sampleState: State = {
  producers: [{ id: 1, name: 'Producteur exemple', parcel: 'Parcelle A' }],
  lots: [
    { id: 1, producer_id: 1, producer: 'Producteur exemple', collected_on: sampleDate, collected_g: 80000, received_on: sampleDate, received_g: 78000, accepted_g: 74000, available_g: 44000, grade: 'A', note: 'Écart de pesée et tri' },
    { id: 2, producer_id: 1, producer: 'Producteur exemple', collected_on: sampleDate, collected_g: 45000, received_on: sampleDate, received_g: 45000, accepted_g: 44000, available_g: 29000, grade: 'B', note: 'Tri' },
  ],
  batches: [
    { id: 1, product: 'Purée de tomates', made_on: sampleDate, output_g: 28000, lot_id: 1, input_g: 30000 },
    { id: 1, product: 'Purée de tomates', made_on: sampleDate, output_g: 28000, lot_id: 2, input_g: 15000 },
  ],
};

export function OperationsDashboard({ preview = false }: { preview?: boolean }) {
  const token = preview ? null : getV03SessionToken();
  const {settings}=useWorkspace();
  const [state,setState]=useState<State|null>(preview ? sampleState : null);
  const [panel,setPanel]=useState(0);
  const [from,setFrom]=useState('');
  const [to,setTo]=useState('');
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [busy,setBusy]=useState(false);
  const [selectedProducer,setSelectedProducer]=useState<Producer|null>(null);
  const [selectedLot,setSelectedLot]=useState<Lot|null>(null);
  async function refresh() { setState(await request('state')); }
  useEffect(()=>{if(token) void refresh().catch(e=>setError(e.message));},[token]);
  async function save(event:FormEvent<HTMLFormElement>, path:string) {
    event.preventDefault();
    const form=event.currentTarget;
    const values=new FormData(form);
    const str=(name:string)=>String(values.get(name) || '');
    const weight=(name:string)=>Math.round(Number(str(name))*1000);
    const payloads={
      producers:{name:str('name'),parcel:str('parcel')},
      lots:{producer_id:Number(str('producer')),collected_on:str('date'),collected_g:weight('collected')},
      receipt:{lot_id:Number(str('lot')),received_on:str('date'),received_g:weight('received'),accepted_g:weight('accepted'),grade:str('grade'),note:str('note')},
      batches:{product:str('product'),made_on:str('date'),output_g:weight('output'),inputs:[...values.keys()].filter(k=>k.startsWith('input-') && str(k)!=='').map(k=>({lot_id:Number(k.slice(6)),input_g:weight(k)}))}
    };
    setBusy(true);setError('');setNotice('');
    try {
      const selected=path==='producers'?selectedProducer:path==='lots'?selectedLot:null;
      const result=await request(selected?path+'/'+selected.id:path,payloads[path as keyof typeof payloads],selected?'PUT':'POST');
      if (selected) {
        setSelectedProducer(null);
        setSelectedLot(null);
      }
      form.reset();
      setNotice('Enregistrement confirmé · référence '+result.id);
      await refresh();
    } catch(e) {setError((e as Error).message);}
    finally {setBusy(false);}
  }
  async function remove(path:string,id:number) {
    if (!window.confirm('Supprimer cet enregistrement sans dépendance ?')) return;
    setBusy(true);setError('');setNotice('');
    try {
      await request(path+'/'+id,undefined,'DELETE');
      setSelectedProducer(null);
      setSelectedLot(null);
      await refresh();
      setNotice('Suppression confirmée.');
    } catch (error) {
      setError((error as Error).message);
    } finally { setBusy(false); }
  }
  if (!preview && !token) return <section className="wrap section"><h1>Tableau de bord</h1><Link to="/connexion">Se connecter pour accéder au pilotage</Link></section>;
  if (!state) return <section className="wrap section"><h1>Tableau de bord</h1><p role="status">{error || 'Chargement des opérations…'}</p><Link to="/connexion">Se reconnecter</Link></section>;

  const inPeriod=(d:string)=> (!from || d>=from) && (!to || d<=to);
  const received=state.lots.filter(l=>l.received_on && inPeriod(l.received_on));
  const pending=state.lots.filter(l=>!l.received_on);
  const usable=state.lots.filter(l=>(l.available_g || 0)>0);
  const grouped=new Map<number,Input[]>();
  const references = new Map<number, string[]>();
  for (const row of state.batches) {
    const batch = grouped.get(row.id);
    if (batch) batch.push(row);
    else grouped.set(row.id, [row]);
    const reference = 'PF-' + row.id;
    const lotReferences = references.get(row.lot_id);
    if (lotReferences) lotReferences.push(reference);
    else references.set(row.lot_id, [reference]);
  }
  const finished=[...grouped.values()];
  const periodBatches=finished.filter(rows=>inPeriod(rows[0].made_on));
  const output=periodBatches.reduce((sum,rows)=>sum+rows[0].output_g,0);
  const consumed=periodBatches.flat().reduce((sum,row)=>sum+row.input_g,0);
  const total=received.reduce((sum,l)=>sum+(l.received_g || 0),0);
  const accepted=received.reduce((sum,l)=>sum+(l.accepted_g || 0),0);
  const grades=['A','B','C','REJET'].map(g=>[g,received.filter(l=>l.grade===g).length] as const);
  const daily = new Map<string, { received: number; accepted: number }>();
  let max = 1;
  for (const lot of received) {
    if (!lot.received_on) continue;
    const weights = daily.get(lot.received_on) ?? { received: 0, accepted: 0 };
    weights.received += lot.received_g ?? 0;
    weights.accepted += lot.accepted_g ?? 0;
    daily.set(lot.received_on, weights);
    max = Math.max(max, weights.received);
  }
  const dailyRows = [...daily.entries()].sort(([a], [b]) => a.localeCompare(b));
  const submit=<button disabled={busy} type="submit">{busy?'Enregistrement…':'Enregistrer'}</button>;
  const producerIdsWithLots = new Set(state.lots.map(lot=>lot.producer_id));
  const lotReport=(rows:Lot[],title:string)=><ReportRegister title={title}
    columns={['Lot','Producteur','Date de collecte','Collecté','Réception','Accepté','Classe','Motif','Lots finis']} filterIndex={6}
    rows={rows.map(l=>['TOM-'+l.id,l.producer,l.collected_on,kg(l.collected_g),l.received_on,kg(l.accepted_g),l.grade||'En attente',l.note,references.get(l.id)?.join(', ')])}/>;
  const lotTable=(lots:Lot[], editable=false)=><Table headers={['Lot','Producteur','Collecté','Reçu','Accepté','Disponible','Classe','Motif','Lots finis', ...(editable ? ['Actions'] : [])]}>{lots.map(l=><tr key={l.id}><td>TOM-{l.id}</td><td>{l.producer}</td><td>{kg(l.collected_g)}</td><td>{kg(l.received_g)}</td><td>{kg(l.accepted_g)}</td><td>{kg(l.available_g)}</td><td>{l.grade || 'En attente'}</td><td>{l.note || '—'}</td><td>{references.get(l.id)?.join(', ') || '—'}</td>{editable && <td>{!l.received_on ? <>
    <button type="button" disabled={busy} onClick={()=>setSelectedLot(l)}>Modifier</button>{' '}
    <button type="button" disabled={busy} onClick={()=>void remove('lots',l.id)}>Supprimer</button>
  </> : 'Réception validée'}</td>}</tr>)}</Table>;
  return <div className="ops-layout">
    <aside><strong>TANTSAHA MIOMBONA</strong><nav aria-label="Pilotage">{panels.map((p,i)=>{
      const Icon = panelIcons[i];
      return <button type="button" key={p} aria-current={panel===i?'page':undefined} onClick={()=>{setPanel(i);setNotice('');setError('');}}><Icon size={18} aria-hidden="true" />{p}</button>;
    })}</nav>{!preview && <><Link to="/mon-espace">Mon compte</Link><Link to="/gestion-produits-sqlite">Fiches catalogue</Link><Link to="/parametres">Paramètres</Link><Link to="/admin-parametres">Publication</Link><Link to="/commerce">Commandes, stock et ventes</Link><Link to="/demandes-contact">Demandes de contact</Link></>}</aside>
    <section className="ops-main"><h1>{panels[panel]}</h1>
      {preview && <p className="ops-preview-badge" role="status">Aperçu en lecture seule · Données fictives</p>}
      {error && <p className="ops-error" role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {panel===0 && <>
        <div className="ops-filters"><label>Du<input type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label><label>Au<input type="date" value={to} onChange={e=>setTo(e.target.value)}/></label><button type="button" onClick={()=>window.print()}>Imprimer</button></div>
        {!preview && <DashboardSummary from={from} to={to}/>}
        {from && to && from>to && <p role="alert">La date de fin doit suivre la date de début.</p>}
        <div className="ops-cards">{[['Producteurs livrants',new Set(received.map(l=>l.producer)).size],['Lots reçus',received.length],['Quantité reçue',kg(total)],['Classes A et B',percent(grades[0][1]+grades[1][1],received.length)],['Rejet à réception',percent(total-accepted,total)],['Rendement massique',percent(output,consumed)]].map(([name,value],index)=>{
          const Icon = metricIcons[index];
          return <article key={name}><Icon size={19} aria-hidden="true" /><span>{name}</span><strong>{value}</strong></article>;
        })}</div>
        <div className="ops-grid"><article><h2>Quantités reçues par jour</h2>{daily.size ? dailyRows.map(([day,weights])=><div className="ops-bar" key={day}><time dateTime={day}>{day}</time><meter max={max} value={weights.received} aria-label={day}/><span>{kg(weights.received)}</span></div>) : <p>Aucune réception sur cette période.</p>}</article>
        <article><h2>Qualité des lots</h2>{grades.map(([g,count])=><div className="ops-bar" key={g}><span>{g}</span><meter max={Math.max(1,received.length)} value={count} aria-label={g}/><span>{count}</span></div>)}</article>
        {settings.show_alerts!=='non' && <article><h2>Alertes de réception</h2><p>{pending.length} lot(s) collecté(s) en attente de réception.</p><p>{received.filter(l=>l.note).length} réception(s) avec motif enregistré sur la période.</p><button type="button" onClick={()=>setPanel(3)}>Ouvrir les réceptions</button></article>}
        <article><h2>Évolution des rejets</h2>{dailyRows.map(([day,weights])=><div className="ops-bar" key={day}><time dateTime={day}>{day}</time><meter max={Math.max(weights.received, 1)} value={weights.received - weights.accepted} aria-label={day}/><span>{percent(weights.received - weights.accepted, weights.received)}</span></div>)}</article></div>
        {!preview && lotReport(received,'Réceptions de la période')}
        <h2>Derniers lots reçus</h2>{lotTable([...received].sort((a,b)=>(b.received_on || '').localeCompare(a.received_on || '') || b.id-a.id).slice(0,10))}
      </>}
      {panel===1 && <>
        {!preview && <form key={selectedProducer?.id ?? 'new'} onSubmit={e=>void save(e,'producers')}>
          <Field name="name" label="Producteur" defaultValue={selectedProducer?.name}/>
          <Field name="parcel" label="Parcelle" defaultValue={selectedProducer?.parcel}/>
          {submit}{selectedProducer && <button type="button" disabled={busy} onClick={()=>setSelectedProducer(null)}>Annuler la modification</button>}
        </form>}
        {!preview && <ReportRegister title="Producteurs et parcelles" columns={['Référence','Producteur','Parcelle']} rows={state.producers.map(row=>[row.id,row.name,row.parcel])}/>}
        <Table headers={['Producteur','Parcelle', ...(!preview ? ['Actions'] : [])]}>{state.producers.map(p=><tr key={p.id}><td>{p.name}</td><td>{p.parcel}</td>
          {!preview && <td>{producerIdsWithLots.has(p.id) ? 'Parcelle liée à une collecte' : <>
            <button type="button" disabled={busy} onClick={()=>setSelectedProducer(p)}>Modifier</button>{' '}
            <button type="button" disabled={busy} onClick={()=>void remove('producers',p.id)}>Supprimer</button>
          </>}</td>}
        </tr>)}</Table>
      </>}
      {panel===2 && <>
        {!preview && <form key={selectedLot?.id ?? 'new'} onSubmit={e=>void save(e,'lots')}>
          <label>Producteur et parcelle<select name="producer" required defaultValue={selectedLot?.producer_id ?? ''}>
            <option value="">Choisir</option>{state.producers.map(p=><option key={p.id} value={p.id}>{p.name} · {p.parcel}</option>)}
          </select></label>
          <Field name="date" label="Date de collecte" type="date" defaultValue={selectedLot?.collected_on}/>
          <Field name="collected" label="Quantité collectée (kg)" type="number" defaultValue={selectedLot ? selectedLot.collected_g/1000 : undefined}/>
          {submit}{selectedLot && <button type="button" disabled={busy} onClick={()=>setSelectedLot(null)}>Annuler la modification</button>}
        </form>}
        {!preview && lotReport(state.lots,'Collectes')}{lotTable(state.lots,!preview)}
      </>}
      {panel===3 && <>{!preview && <form onSubmit={e=>void save(e,'receipt')}><label>Lot<select name="lot" required><option value="">Choisir</option>{pending.map(l=><option key={l.id} value={l.id}>TOM-{l.id} · {l.producer} · {kg(l.collected_g)}</option>)}</select></label><Field name="date" label="Date de réception" type="date"/><Field name="received" label="Quantité reçue (kg)" type="number"/><Field name="accepted" label="Quantité acceptée (kg)" type="number"/><label>Classe<select name="grade" required>{grades.map(([g])=><option key={g}>{g}</option>)}</select></label><Field name="note" label="Motif d’écart ou observation" required={false}/>{submit}</form>}{!preview && lotReport(state.lots,'Réceptions et qualité')}{lotTable(state.lots)}<button className="ops-print" type="button" onClick={()=>window.print()}>Imprimer le registre</button></>}
      {panel===4 && <>{!preview && <form onSubmit={e=>void save(e,'batches')}><Field name="product" label="Produit fabriqué"/><Field name="date" label="Date de transformation" type="date"/><Field name="output" label="Quantité produite (kg)" type="number"/><fieldset><legend>Quantités consommées par lot</legend>{usable.length ? usable.map(l=><Field key={l.id} name={'input-'+l.id} label={`TOM-${l.id} · ${l.producer} · ${kg(l.available_g)} disponible · saisir en kg`} type="number" required={false}/>) : <p>Aucun lot accepté disponible.</p>}</fieldset>{submit}</form>}<h2>Matière première restante</h2>{!preview && lotReport(usable,'Matières premières restantes')}{lotTable(usable)}</>}
      {panel===5 && <><h2>Entrées de produits finis</h2>
        {!preview && <ReportRegister title="Produits finis" columns={['Lot fini','Produit','Date','Poids produit','Lots sources']} rows={finished.map(rows=>[
          'PF-'+rows[0].id,rows[0].product,rows[0].made_on,kg(rows[0].output_g),rows.map(r=>'TOM-'+r.lot_id).join(', ')
        ])}/>}<Table headers={['Lot fini','Produit','Date','Poids produit','Écart matière','Lots sources']}>{finished.map(rows=>{const first=rows[0];return <tr key={first.id}><td>PF-{first.id}</td><td>{first.product}</td><td>{first.made_on}</td><td>{kg(first.output_g)}</td><td>{kg(rows.reduce((s,r)=>s+r.input_g,0)-first.output_g)}</td><td>{rows.map(r=>`TOM-${r.lot_id} (${kg(r.input_g)})`).join(', ')}</td></tr>})}</Table><button className="ops-print" type="button" onClick={()=>window.print()}>Imprimer le registre</button></>}
    </section>
  </div>;
}
