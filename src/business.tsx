import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { apiBase } from './api-base';
import { getV03SessionToken } from './compte08';
import './business.css';
import { ReportRegister } from './reports';

export async function businessRequest<T>(path: string, method = 'GET', body?: object, authenticated = true): Promise<T> {
  const token = authenticated ? getV03SessionToken() : null;
  const headers = new Headers();
  if (token) headers.set('Authorization', 'Bearer ' + token);
  if (body) headers.set('Content-Type', 'application/json');
  const response = await fetch(apiBase + '/api/' + path, { method, headers, body: body && JSON.stringify(body) });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) throw new Error(result?.error || 'Service indisponible.');
  return result as T;
}

export function makeRequestKey() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
}

function useBusinessState<T>(path: string) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);

  useEffect(() => {
    let active = true;
    businessRequest<T>(path).then(result => { if (active) setData(result); })
      .catch((err: Error) => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [path]);

  async function run(action: () => Promise<void>, success: string) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await action();
      setMessage(success);
      setData(await businessRequest<T>(path));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  return { data, error, message, busy, run };
}

type Product = { id:string; name:string; unit:string; price:number; balance:number };
type Line = { product_id:string; name:string; quantity:number; unit_price:number };
type Order = { id:number; status:'BROUILLON'|'VENDUE'|'ANNULEE'; customer:string; revision:number; amount:number|null; sale_id:number|null; lines:Line[] };
type DraftLine = Pick<Line, 'product_id'|'quantity'>;
type CommerceState = {
  admin:boolean; products:Product[]; orders:Order[];
  customers:{id:number;name:string;role:string}[];
  batches:{id:number;product:string;available_g:number}[];
  movements:{id:number;name:string;delta:number;note:string;batch_id:number|null;sale_id:number|null}[];
  totals:{sales:number;revenue:number}|null;
};
const ariary = (value: number) => value.toLocaleString('fr-FR') + ' Ar';
const emptyLine = () => ({ product_id:'', quantity:1 });

function OrderEditor({ state, current, busy, submit, cancel }: {
  state:CommerceState; current:Order|null; busy:boolean;
  submit:(lines:DraftLine[], customer?:number)=>void; cancel:()=>void;
}) {
  const [lines, setLines] = useState<DraftLine[]>(() => current?.lines.map(({product_id,quantity}) => ({product_id,quantity})) ?? [emptyLine()]);
  const [customer, setCustomer] = useState('');
  const [validation, setValidation] = useState('');
  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (new Set(lines.map(line=>line.product_id)).size !== lines.length) {
      setValidation('Sélectionnez chaque produit une seule fois.');
      return;
    }
    setValidation('');
    submit(lines,customer ? Number(customer) : undefined);
  }
  function update(index: number, line: DraftLine) {
    setLines(previous=>previous.map((item,i)=>i===index ? line : item));
  }
  return <form className="business-card business-form" onSubmit={send}>
    <h2>{current ? 'Modifier la commande N° '+current.id : 'Nouvelle commande'}</h2>
    <p>Les brouillons ne réservent pas le stock. Le contrôle est effectué lors de la vente.</p>
    {state.admin && !current && <label>Acheteur<select value={customer} onChange={e=>setCustomer(e.target.value)}>
      <option value="">Compte connecté</option>
      {state.customers.map(person=><option key={person.id} value={person.id}>{person.name} · {person.role}</option>)}
    </select></label>}
    {lines.map((line,index)=><div className="business-line" key={index}>
      <label>Produit {index+1}<select required value={line.product_id} onChange={event=>update(index,{...line,product_id:event.target.value})}>
        <option value="">Choisir un produit</option>
        {state.products.map(product=><option key={product.id} value={product.id}>{product.name} · {ariary(product.price)} · {product.balance} en stock</option>)}
      </select></label>
      <label>Quantité {index+1}<input type="number" min="1" max="10000" step="1" required value={line.quantity || ''} onChange={event=>update(index,{...line,quantity:Number(event.target.value)})}/></label>
      {lines.length>1 && <button type="button" disabled={busy} onClick={()=>setLines(items=>items.filter((_,i)=>i!==index))}>Retirer la ligne {index+1}</button>}
    </div>)}
    {validation && <p role="alert">{validation}</p>}
    <div className="business-actions">
      {lines.length<20 && <button type="button" disabled={busy} onClick={()=>setLines(items=>[...items,emptyLine()])}>Ajouter un produit</button>}
      <button type="submit" className="btn primary" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer le brouillon'}</button>
      <button type="button" disabled={busy} onClick={cancel}>Fermer</button>
    </div>
  </form>;
}

function StockEditor({state,busy,save}:{state:CommerceState;busy:boolean;save:(body:object,form:HTMLFormElement)=>void}) {
  const [batch,setBatch] = useState('');
  function send(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form=event.currentTarget, data=new FormData(form);
    save({ product_id:data.get('product'),delta:Number(data.get('delta')),note:data.get('note'),
      batch_id:batch ? Number(batch) : null, grams_per_unit:batch ? Number(data.get('grams')) : undefined },form);
  }
  return <form className="business-card business-form" onSubmit={send}>
    <h2>Mouvement de stock</h2>
    <label>Produit<select name="product" required><option value="">Choisir un produit</option>{state.products.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
    <label>Quantité signée<input name="delta" type="number" min={batch ? 1 : -1000000} max="1000000" step="1" required /></label>
    <small>Quantité positive pour une entrée, négative pour une sortie.</small>
    <label>Lot fini de conditionnement<select value={batch} onChange={event=>setBatch(event.target.value)}>
      <option value="">Sans lot fini associé</option>
      {state.batches.map(item=><option key={item.id} value={item.id}>PF-{item.id} · {item.product} · {item.available_g} g disponibles</option>)}
    </select></label>
    {batch && <label>Grammes par unité<input name="grams" type="number" min="1" max="1000000" required /></label>}
    <label>Motif<input name="note" required minLength={3} maxLength={200}/></label>
    <button type="submit" className="btn primary" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer le mouvement'}</button>
  </form>;
}

export function CommercePage() {
  const {data,error,message,busy,run} = useBusinessState<CommerceState>('commerce/state');
  const [editing,setEditing] = useState<Order|null|undefined>(undefined);
  const [stockOpen,setStockOpen] = useState(false);
  const orderKey = useRef<string>();
  const moveKey = useRef<string>();
  function saveOrder(lines:DraftLine[],customer_id?:number) {
    void run(async()=>{
      if (editing) await businessRequest('commerce/orders/'+editing.id,'PUT',{lines,revision:editing.revision});
      else {
        orderKey.current ??= makeRequestKey();
        await businessRequest('commerce/orders','POST',{lines,customer_id,key:orderKey.current});
      }
      orderKey.current=undefined;
      setEditing(undefined);
    },'Brouillon enregistré.');
  }
  function runOrder(order:Order, action:'sell'|'cancel'|'delete') {
    const labels={sell:'Enregistrer la vente et déduire le stock',cancel:'Annuler cette commande',delete:'Supprimer ce brouillon'};
    if (!window.confirm(labels[action]+' ?')) return;
    void run(async()=>{
      const route='commerce/orders/'+order.id;
      if(action==='delete') await businessRequest(route+'?revision='+order.revision,'DELETE');
      else await businessRequest(route+'/'+action,'POST',{revision:order.revision});
    },action==='sell'?'Vente enregistrée. Stock mis à jour.':action==='cancel'?'Commande annulée.':'Brouillon supprimé.');
  }

  return <section className="wrap section business-page">
    <div className="business-heading"><div><h1>Commandes et ventes</h1><p>Les opérations de cette page sont enregistrées dans la base locale.</p></div>
      <Link className="btn outline" to={data?.admin?'/dashboard':'/mon-espace'}>Retour à l’espace de gestion</Link>
    </div>
    {error && <p role="alert" className="business-error">{error} <button type="button" disabled={busy} onClick={()=>void run(async()=>{},'Données actualisées.')}>Actualiser</button></p>}
    {message && <p role="status" className="business-status">{message}</p>}
    {!data && !error && <p role="status">Chargement des commandes…</p>}
    {!data && error && !getV03SessionToken() && <Link to="/connexion">Se connecter</Link>}
    {data && <>
      {data.totals && <div className="business-metrics">
        <article className="business-card"><span>Ventes enregistrées</span><strong>{data.totals.sales}</strong></article>
        <article className="business-card"><span>Montant des ventes</span><strong>{ariary(data.totals.revenue)}</strong></article>
      </div>}
      <div className="business-actions">
        {editing===undefined && <button type="button" className="btn primary" disabled={busy || !data.products.length} onClick={()=>setEditing(null)}>Nouvelle commande</button>}
        {data.admin && <button type="button" aria-expanded={stockOpen} onClick={()=>setStockOpen(open=>!open)}>{stockOpen?'Fermer le mouvement':'Mouvement de stock'}</button>}
      </div>
      {data.products.length===0 && <p>Aucun produit commercial disponible. {data.admin && <Link to="/gestion-produits-sqlite">Créer une fiche produit</Link>}</p>}
      {editing!==undefined && <OrderEditor key={editing?.id ?? 'new'} state={data} current={editing} busy={busy} submit={saveOrder}
        cancel={()=>{setEditing(undefined);orderKey.current=undefined;}}/>}
      {data.admin && stockOpen && <StockEditor state={data} busy={busy} save={(body,form)=>void run(async()=>{
        moveKey.current ??= makeRequestKey();
        await businessRequest('commerce/movements','POST',{...body,key:moveKey.current});
        form.reset();
        setStockOpen(false);
        moveKey.current=undefined;
      },'Mouvement de stock enregistré.')}/>}
      {data.admin && <section className="business-card"><h2>Stock</h2>
        {data.products.length ? <div className="business-table" tabIndex={0} role="region" aria-label="Stock des produits"><table>
          <thead><tr><th>Produit</th><th>Unité</th><th>Disponible</th></tr></thead>
          <tbody>{data.products.map(product=><tr key={product.id}><td>{product.name}</td><td>{product.unit || 'Unité'}</td><td>{product.balance}</td></tr>)}</tbody>
        </table></div> : <p>Aucun produit.</p>}
      </section>}
      <ReportRegister title="Commandes et ventes" columns={['Commande','État','Acheteur','Vente','Total Ar']} filterIndex={1}
        rows={data.orders.map(order=>[order.id,order.status,order.customer,order.sale_id,order.amount??order.lines.reduce((sum,line)=>sum+line.quantity*line.unit_price,0)])}/>
      {data.admin && <ReportRegister title="Stock disponible" columns={['Référence','Produit','Unité','Quantité']} rows={data.products.map(p=>[p.id,p.name,p.unit,p.balance])}/>}
      {data.admin && <ReportRegister title="Derniers mouvements" columns={['Référence','Produit','Variation','Motif','Lot fini','Vente']} rows={data.movements.map(m=>[m.id,m.name,m.delta,m.note,m.batch_id,m.sale_id])}/>}
      <section className="business-card"><h2>{data.admin?'Registre des commandes':'Mes commandes'}</h2>
        {!data.orders.length && <p>Aucune commande enregistrée.</p>}
        {data.orders.map(order=><article className="business-order" key={order.id}>
          <header><h3>Commande N° {order.id}</h3><strong>{order.status==='VENDUE'?'Vendue':order.status==='ANNULEE'?'Annulée':'Brouillon'}</strong></header>
          {data.admin && <p>Acheteur · {order.customer}</p>}
          <ul>{order.lines.map(line=><li key={line.product_id}>{line.name} · {line.quantity} × {ariary(line.unit_price)}</li>)}</ul>
          <strong>Total {ariary(order.amount ?? order.lines.reduce((sum,line)=>sum+line.quantity*line.unit_price,0))}</strong>
          {order.sale_id!==null && <p>Vente N° {order.sale_id}</p>}
          {order.status==='BROUILLON' && <div className="business-actions">
            <button type="button" disabled={busy || editing!==undefined} onClick={()=>setEditing(order)}>Modifier</button>
            {data.admin && <button type="button" className="btn primary" disabled={busy} onClick={()=>runOrder(order,'sell')}>Enregistrer la vente</button>}
            <button type="button" disabled={busy} onClick={()=>runOrder(order,'cancel')}>Annuler la commande</button>
            <button type="button" disabled={busy} onClick={()=>runOrder(order,'delete')}>Supprimer le brouillon</button>
          </div>}
        </article>)}
      </section>
      {data.admin && <section className="business-card"><h2>Historique des 100 derniers mouvements</h2>
        {!data.movements.length ? <p>Aucun mouvement.</p> : <div className="business-table" tabIndex={0} role="region" aria-label="Historique des mouvements"><table>
          <thead><tr><th>Référence</th><th>Produit</th><th>Variation</th><th>Motif</th><th>Origine</th></tr></thead>
          <tbody>{data.movements.map(move=><tr key={move.id}><td>{move.id}</td><td>{move.name}</td><td>{move.delta>0?'+':''}{move.delta}</td><td>{move.note}</td><td>{move.batch_id?'PF-'+move.batch_id:move.sale_id?'Vente '+move.sale_id:'Ajustement'}</td></tr>)}</tbody>
        </table></div>}
      </section>}
    </>}
  </section>;
}

type ContactRequest = {id:number;name:string;email:string;subject:string;message:string;status:'NOUVEAU'|'TRAITE';created_at:string};

export function ContactInbox() {
  const {data,error,message,busy,run} = useBusinessState<{requests:ContactRequest[]}>('admin/contact');
  return <section className="wrap section business-page">
    <div className="business-heading"><h1>Demandes de contact</h1><Link className="btn outline" to="/dashboard">Tableau de bord</Link></div>
    {!data && !error && <p role="status">Chargement…</p>}
    {error && <p role="alert" className="business-error">{error}</p>}
    {message && <p role="status" className="business-status">{message}</p>}
    {data?.requests.length===0 && <p>Aucune demande reçue.</p>}
    {data && <ReportRegister title="Demandes de contact" columns={['Référence','Objet','Nom','État','Date UTC']} filterIndex={3}
      rows={data.requests.map(item=>[item.id,item.subject,item.name,item.status,item.created_at])}/>}
    {data?.requests.map(item=><article key={item.id} className="business-card">
      <h2>{item.subject}</h2><p>{item.name} · {item.email}</p><p>{item.message}</p>
      <p>{item.created_at} UTC · {item.status==='TRAITE'?'Traitée':'Nouvelle'}</p>
      <button type="button" disabled={busy} onClick={()=>void run(async()=>{
        await businessRequest('admin/contact/'+item.id,'PUT',{status:item.status==='TRAITE'?'NOUVEAU':'TRAITE'});
      },'Statut enregistré.')}>{item.status==='TRAITE'?'Rouvrir':'Marquer comme traitée'}</button>
    </article>)}
  </section>;
}
