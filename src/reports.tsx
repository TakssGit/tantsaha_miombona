import { useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useWorkspace, workspaceDate, workspaceLogo } from './workspace-context';
import './workspace.css';

type Cell = string|number|null|undefined;
export type ReportRow = Cell[];

export function DocumentPreview({title,children,close,landscape=false}:{title:string;children:ReactNode;close:()=>void;landscape?:boolean}) {
  const workspace=useWorkspace(), dialog=useRef<HTMLDialogElement>(null), heading=useId();
  const [generatedAt]=useState(()=>new Date());
  useEffect(()=>{
    const element=dialog.current;
    element?.showModal();
    return ()=>element?.close();
  },[]);
  return createPortal(<dialog ref={dialog} aria-labelledby={heading} className={'tm-print-dialog '+(landscape?'tm-landscape':'')}
    onCancel={event=>{event.preventDefault();close();}}>
    <div className="tm-report-controls">
      <button type="button" className="btn primary" onClick={()=>window.print()}>Imprimer / Enregistrer en PDF</button>
      <button type="button" onClick={close}>Fermer l’aperçu</button>
    </div>
    <article className="tm-paper">
      <header><img src={workspaceLogo(workspace)} alt=""/><div><strong>{workspace.identity.site_name||'Tantsaha Miombona'}</strong>
        {workspace.settings.organization && <p>{workspace.settings.organization}</p>}
        {[workspace.identity.contact_address,workspace.identity.contact_phone,workspace.identity.contact_email].filter(Boolean).length>0 &&
          <p>{[workspace.identity.contact_address,workspace.identity.contact_phone,workspace.identity.contact_email].filter(Boolean).join(' · ')}</p>}
      </div></header>
      <h1 id={heading}>{title}</h1>
      <p>Généré le {workspaceDate(workspace,generatedAt)}</p>
      {children}
      <footer>{workspace.identity.site_name||'Tantsaha Miombona'} · {title}</footer>
    </article>
  </dialog>,document.body);
}

function Table({columns,rows,select}:{columns:string[];rows:ReportRow[];select?:(row:ReportRow)=>void}) {
  return <div className="business-table" tabIndex={0} role="region" aria-label="Tableau du rapport"><table>
    <thead><tr>{columns.map((column,index)=><th scope="col" key={index}>{column}</th>)}{select && <th scope="col">Fiche</th>}</tr></thead>
    <tbody>{rows.map((row,index)=><tr key={index}>{row.map((value,i)=><td key={i}>{value??'—'}</td>)}
      {select && <td><button type="button" onClick={()=>select(row)}>Aperçu</button></td>}</tr>)}</tbody>
  </table></div>;
}
function cell(value:Cell) {
  let text=String(value??'');
  if(typeof value==='string' && /^(?:\s*[=+\-@]|[\t\r\n])/.test(text)) text="'"+text;
  return '"'+text.replace(/"/g,'""')+'"';
}

export function ReportRegister({title,columns,rows,filterIndex}:{title:string;columns:string[];rows:ReportRow[];filterIndex?:number}) {
  const {settings}=useWorkspace();
  const [search,setSearch]=useState(''),[filter,setFilter]=useState(''),[sort,setSort]=useState(''),[page,setPage]=useState(1);
  const [print,setPrint]=useState<ReportRow[]|null>(null);
  const choices=filterIndex===undefined?[]:[...new Set(rows.map(row=>String(row[filterIndex]??'')))].sort();
  const matching=rows.filter(row=>row.some(value=>String(value??'').toLocaleLowerCase('fr').includes(search.trim().toLocaleLowerCase('fr'))) &&
    (!filter || (filterIndex!==undefined && String(row[filterIndex])===filter)));
  if(sort) {
    const [index,direction]=sort.split(':').map(Number);
    matching.sort((a,b)=>direction*String(a[index]??'').localeCompare(String(b[index]??''),'fr',{numeric:true}));
  }
  const size=Number(settings.page_size)||15, maxPage=Math.max(1,Math.ceil(matching.length/size)), current=Math.min(page,maxPage);
  function exportCsv() {
    const contents='\uFEFF'+[columns,...matching].map(row=>row.map(cell).join(';')).join('\r\n');
    const url=URL.createObjectURL(new Blob([contents],{type:'text/csv;charset=utf-8'}));
    const anchor=document.createElement('a');
    anchor.href=url;anchor.download=title.toLowerCase().replace(/[^a-z0-9]+/gi,'-')+'.csv';anchor.click();
    window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  return <details className="business-card tm-register">
    <summary>{title} · rapports et exports</summary>
    <div className="business-actions">
      <label>Rechercher<input type="search" value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}} /></label>
      {filterIndex!==undefined && <label>{columns[filterIndex]}<select value={filter} onChange={e=>{setFilter(e.target.value);setPage(1);}}><option value="">Tous</option>
        {choices.filter(Boolean).map(value=><option key={value}>{value}</option>)}</select></label>}
      <label>Trier<select value={sort} onChange={e=>{setSort(e.target.value);setPage(1);}}><option value="">Ordre du registre</option>
        {columns.flatMap((name,index)=>[<option key={index+'a'} value={index+':1'}>{name} ↑</option>,
          <option key={index+'d'} value={index+':-1'}>{name} ↓</option>])}</select></label>
      <button type="button" onClick={()=>setPrint(matching)} disabled={!matching.length}>Aperçu avant impression</button>
      <button type="button" onClick={exportCsv} disabled={!matching.length}>Exporter CSV</button>
    </div>
    <p role="status">{matching.length} résultat(s) · Page {current} sur {maxPage}</p>
    {matching.length>0 && <Table columns={columns} rows={matching.slice((current-1)*size,current*size)} select={row=>setPrint([row])}/>}
    <div className="business-actions">
      <button type="button" disabled={current<=1} onClick={()=>setPage(current-1)}>Précédent</button>
      <button type="button" disabled={current>=maxPage} onClick={()=>setPage(current+1)}>Suivant</button>
    </div>
    {print && <DocumentPreview title={print.length===1?title+' · fiche':title} landscape={columns.length>5} close={()=>setPrint(null)}>
      <Table columns={columns} rows={print}/>
    </DocumentPreview>}
  </details>;
}
