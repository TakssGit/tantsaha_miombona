import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { businessRequest } from './business';
import { ReportRegister } from './reports';
import { useWorkspace } from './workspace-context';

type Summary={producers:number;parcels:number;collected:number;finished:number;sold:number;revenue:number;
  trend:{period:string;grams:number}[];audit:{id:number;action:string;created_at:string}[]};

export function DashboardSummary({from,to}:{from:string;to:string}) {
  const {settings}=useWorkspace();
  const [result,setResult]=useState<Summary>(),[error,setError]=useState('');
  const [retry,setRetry]=useState(0);
  const invalid=Boolean(from && to && from>to);
  useEffect(()=>{
    let live=true;
    setResult(undefined);setError('');
    if(invalid)return;
    const query=new URLSearchParams({from,to});
    businessRequest<Summary>('dashboard-summary?'+query).then(data=>{if(live)setResult(data);})
      .catch(error=>{if(live)setError(error.message);});
    return ()=>{live=false;};
  },[from,to,invalid,retry]);
  const data=result;
  const number=new Intl.NumberFormat(settings.locale,{maximumFractionDigits:3});
  const money=new Intl.NumberFormat(settings.locale,{style:'currency',currency:settings.currency||'MGA',maximumFractionDigits:0});
  const metrics=data?[
    ['Producteurs enregistrés',number.format(data.producers)], ['Parcelles enregistrées',number.format(data.parcels)],
    ['Quantité collectée',number.format(data.collected/1000)+' kg'], ['Production transformée',number.format(data.finished/1000)+' kg'],
    ['Unités commercialisées',number.format(data.sold)], ['Chiffre d’affaires',money.format(data.revenue)]
  ]:[];
  const max=Math.max(1,...(data?.trend.map(item=>item.grams)||[]));
  return <section className="tm-workspace">
    <div className="tm-dashboard-links" aria-label="Accès directs">
      <Link className="btn primary" to="/commerce">Commandes et stock</Link>
      <Link className="btn outline" to="/gestion-produits-sqlite">Fiches catalogue</Link>
      <Link className="btn outline" to="/demandes-contact">Demandes de contact</Link>
      <Link className="btn outline" to="/parametres">Paramètres</Link>
    </div>
    {error && <p role="alert">{error} <button type="button" onClick={()=>setRetry(value=>value+1)}>Réessayer</button></p>}
    {!data && !error && !invalid && <p role="status">Chargement des indicateurs…</p>}
    {data && <>
      <div className="tm-kpis">{metrics.map(([name,value])=><article className="business-card" key={name}><span>{name}</span><strong>{value}</strong></article>)}</div>
      <p>Les producteurs et parcelles sont comptés sur tout le registre. Les autres chiffres suivent la période choisie.</p>
      {settings.show_trend!=='non' && <article className="business-card">
        <h2>Évolution mensuelle de la production transformée</h2>
        {!data.trend.length && <p>Aucune fabrication pour la période sélectionnée.</p>}
        {data.trend.map(item=><div className="ops-bar" key={item.period}>
          <time dateTime={item.period}>{item.period}</time><meter aria-label={'Production '+item.period} min={0} max={max} value={item.grams}/><span>{number.format(item.grams/1000)} kg</span>
        </div>)}
      </article>}
      <ReportRegister title="Indicateurs de la période" columns={['Indicateur','Valeur']} rows={metrics}/>
      <ReportRegister title="Dernières activités" columns={['Référence','Événement','Date UTC']}
        rows={data.audit.map(row=>[row.id,row.action,row.created_at])}/>
    </>}
  </section>;
}
