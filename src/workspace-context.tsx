import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { businessRequest } from './business';

export type Workspace = {
  settings: Record<string,string>;
  legal: Record<string,string>|null;
  publishedAt: string|null;
  identity: Record<string,string>;
};
const initial:Workspace = {
  settings:{page_size:'15', locale:'fr-MG', timezone:'Indian/Antananarivo', date_format:'court', currency:'MGA'},
  legal:null, publishedAt:null, identity:{}
};
const Context = createContext(initial);
export const useWorkspace = () => useContext(Context);
export const refreshWorkspace = () => window.dispatchEvent(new Event('workspace-refresh'));
export const workspaceLogo = (workspace:Workspace) => workspace.settings.logo || import.meta.env.BASE_URL+'assets/images/tomato-logo.svg';
export function workspaceDate(workspace:Workspace,date:Date) {
  return new Intl.DateTimeFormat(workspace.settings.locale,{ timeZone:workspace.settings.timezone,
    dateStyle:workspace.settings.date_format==='long'?'long':'short' }).format(date);
}
export function WorkspaceProvider({preview,children}:{preview:boolean;children:ReactNode}) {
  const [workspace,setWorkspace]=useState<Workspace>(initial);
  useEffect(()=>{
    if(preview) {
      const controller=new AbortController();
      fetch(import.meta.env.BASE_URL+'workspace-public.json',{signal:controller.signal})
        .then(response=>response.ok?response.json():null)
        .then(snapshot=>{if(snapshot && !controller.signal.aborted)setWorkspace({...initial,...snapshot,settings:{...initial.settings,...snapshot.settings}});})
        .catch(()=>{});
      return ()=>controller.abort();
    }
    let generation=0;
    async function load() {
      const current=++generation;
      try {
        const [response,identity]=await Promise.all([
          businessRequest<Omit<Workspace,'identity'>>('public-workspace','GET',undefined,false),
          businessRequest<{settings:Record<string,string>}>('public-settings','GET',undefined,false),
        ]);
        if(current===generation) setWorkspace({...response,identity:identity.settings});
      } catch { /* Garder l’identité chargée si le serveur est indisponible. */ }
    }
    void load();
    window.addEventListener('workspace-refresh',load);
    return ()=>{generation++;window.removeEventListener('workspace-refresh',load);};
  },[preview]);
  useEffect(()=>{
    document.documentElement.dataset.tmTheme=workspace.settings.theme || 'clair';
    document.documentElement.style.setProperty('--workspace-accent',workspace.settings.accent || '#18583d');
    document.title=workspace.identity.site_name || 'Tantsaha Miombona';
    const custom=document.querySelector<HTMLLinkElement>('link[data-workspace-favicon]');
    if(workspace.settings.favicon && /^https:\/\//i.test(workspace.settings.favicon)) {
      const link=custom||document.createElement('link');
      link.rel='icon';link.href=workspace.settings.favicon;
      link.setAttribute('data-workspace-favicon','');
      if(!custom)document.head.append(link);
    } else custom?.remove();
  },[workspace]);
  return <Context.Provider value={workspace}>{children}</Context.Provider>;
}
