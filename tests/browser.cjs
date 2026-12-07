const os = require('node:os');
const {spawn} = require('node:child_process');
const {mkdtempSync,writeFileSync,cpSync,rmSync,mkdirSync} = require('node:fs');
const assert = require('node:assert/strict');
const path = require('node:path');
const BASELINE = process.argv[2];
const binary = process.env.CHROMIUM_BIN;
if (!BASELINE || !binary) throw Error('Usage : CHROMIUM_BIN=… node tests/browser.cjs chemin-vers-V10');
const workspace = mkdtempSync(path.join(os.tmpdir(), 'tm11-'));
cpSync(path.resolve('dist-pages'), path.join(workspace, 'tantsaha-miombona'), { recursive: true });
cpSync(path.resolve(BASELINE, 'dist-pages'), path.join(workspace, 'baseline'), { recursive: true });
const local = path.join(workspace, 'local');
cpSync(path.resolve('services'), path.join(local, 'services'), {
  recursive: true,
  filter: source => !['data', 'data-demo'].includes(path.basename(source)),
});
cpSync(path.resolve('dist'), path.join(local, 'dist'), { recursive: true });
const captures = process.env.TM_CAPTURE_DIR;
if (captures) mkdirSync(captures, { recursive: true });
const staticServer = spawn('python',['-m','http.server','14407','--bind','127.0.0.1','--directory',workspace]);
const api = spawn('node',[path.join(local, 'services/api-v03/server.cjs'),'--demo']);
let browser, ws;
const sleep = ms=>new Promise(r=>setTimeout(r,ms));
async function until(check) {
  for(let i=0;i<90;i++){
    try{const r=await check();if(r)return r}catch{}
    await sleep(100);
  }
  throw Error('Condition non satisfaite');
}
(async()=>{
  browser = spawn(binary, ['--headless','--no-sandbox','--no-zygote','--single-process','--disable-gpu',
    '--disable-dev-shm-usage','--remote-debugging-port=49407','--user-data-dir='+path.join(workspace,'profile'),'about:blank']);
  const tabs=await until(async()=>await (await fetch('http://127.0.0.1:49407/json/list')).json());
  ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
  await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=rej});
  let seq=0;
  const pending=new Map();
  const exceptions = [], serverErrors = [];
  ws.onmessage=({data})=>{
    const message=JSON.parse(data);
    if(message.id){pending.get(message.id)(message);pending.delete(message.id)}
    if(message.method==='Runtime.exceptionThrown') exceptions.push(message.params.exceptionDetails);
    if(message.method==='Network.responseReceived' && message.params.response.status>=500) serverErrors.push(message.params.response.url);
    if(message.method==='Page.javascriptDialogOpening') void send('Page.handleJavaScriptDialog',{accept:true});
  };
  const send=(method,params={})=>new Promise(res=>{const id=++seq;pending.set(id,res);ws.send(JSON.stringify({id,method,params}));});
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Page.enable');
  const get=async expression=>{
    const response=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
    return response.result?.result?.value;
  };
  await until(async()=> (await fetch('http://127.0.0.1:4305/api/health')).ok);
  await send('Page.navigate',{url:'http://127.0.0.1:4305/connexion'});
  await until(()=>get('!!document.querySelector(".tm-demo-accounts button")'));
  await get('document.querySelector(".tm-demo-accounts button").click()');
  await get('document.querySelector(".tm-form button[type=submit]").click()');
  await until(()=>get('location.pathname==="/dashboard" && !!document.querySelector(".ops-cards")'));
  await send('Page.reload',{ignoreCache:true});
  await until(()=>get('document.readyState==="complete" && !!document.querySelector(".ops-cards")'));
  for (const [route, selector] of [['/mon-espace','.tm-profile'],['/gestion-produits-sqlite','.j08'],['/admin-parametres','.k08wrap'],['/catalogue-dynamique','.k08wrap']]) {
    await send('Emulation.setDeviceMetricsOverride', {width:375,height:850,deviceScaleFactor:1,mobile:false});
    await get(`[...document.querySelectorAll("a")].find(a=>a.getAttribute("href")==="${route}")?.click()`);
    // L'espace membre conserve la session après un changement de document dans le même onglet.
    if (!(await get(`location.pathname==="${route}"`))) await send('Page.navigate',{url:'http://127.0.0.1:4305'+route});
    await until(()=>get(`location.pathname==="${route}" && !!document.querySelector("${selector}")`));
    assert.equal(await get('document.documentElement.scrollWidth > innerWidth'),false, route);
  }
  const preview='http://127.0.0.1:14407/tantsaha-miombona/';
  const baseline='http://127.0.0.1:14407/baseline/';
  async function navigate(base, route, selector) {
    await send('Page.navigate',{url:base+'#'+route});
    await until(()=>get(`location.href===${JSON.stringify(base+'#'+route)} && !!document.querySelector(${JSON.stringify(selector)})`));
  }
  for (const width of [320, 375, 430, 620, 768, 1024, 1440, 1920]) {
    await send('Emulation.setDeviceMetricsOverride', {width,height:850,deviceScaleFactor:1,mobile:false});
    for (const [route,selector] of [['/','.home-hero'],['/a-propos','.about-pillars'],['/catalogue','.catalogue-cover'],['/dashboard','.ops-main'],['/connexion','main h1']]) {
      await navigate(baseline,route,selector);
      const before=await get('document.querySelector("main").textContent.replace(/\\s+/g," ").trim()');
      await navigate(preview,route,selector);
      const after=await get('document.querySelector("main").textContent.replace(/\\s+/g," ").trim()');
      if (!['/','/connexion'].includes(route)) assert.equal(after,before,`Contenu à ${width}px ${route}`);
      const overflow=await get('document.documentElement.scrollWidth > innerWidth');
      assert.equal(overflow,false,`Débordement à ${width}px ${route}`);
      if(captures && (width===375 || width===1440)) {
        const result=await send('Page.captureScreenshot',{format:'png'});
        writeFileSync(path.join(captures, 'v11-'+width+'-'+route.slice(1).replace('/','-')+'.png'),Buffer.from(result.result.data,'base64'));
      }
      assert.equal(await get('getComputedStyle(document.querySelector(".mobile-dock")).display!=="none"'), width<=760);
      if(route==='/' && width===375) {
        await until(()=>get('document.querySelector(".hero-image").naturalWidth>0'));
        assert(await get('document.querySelector(".hero-image").currentSrc.endsWith("/hero-640.webp")'));
      }
      if(route==='/' && width<=1080) {
        await get('document.querySelector(".menu-toggle").click()');
        assert.equal(await get('document.querySelector(".menu-toggle").getAttribute("aria-expanded")'),'true');
        assert.equal(await get('document.documentElement.scrollWidth > innerWidth'),false);
        await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
        await until(()=>get('document.querySelector(".menu-toggle").getAttribute("aria-expanded")==="false"'));
        assert(await get('document.activeElement===document.querySelector(".menu-toggle")'));
      }
    }
  }
  await send('Emulation.setDeviceMetricsOverride', {width:375,height:850,deviceScaleFactor:1,mobile:false});
  await navigate(preview,'/','.home-hero');
  await get('document.querySelector(".mobile-dock a[href$=catalogue]").click()');
  await until(()=>get('!!document.querySelector(".catalogue-cover")'));
  assert(await get('document.querySelector(".mobile-dock a[href$=catalogue]").getAttribute("aria-current")==="page"'));
  await navigate(preview,'/dashboard','.ops-main');
  assert(await get('document.querySelector(".ops-cards").innerText.includes("123 kg")'));

  await get('document.querySelectorAll(".ops-layout nav button")[3].click()');
  assert.equal(await get('document.querySelector(".ops-main h1").textContent'),'Réception et qualité');
  assert.equal(await get('document.querySelectorAll(".ops-main form").length'),0);
  await navigate(preview,'/catalogue','.catalogue-cover');
  await get('document.querySelectorAll(".filter")[1].click()');
  assert(await get('document.querySelectorAll(".filter")[1].getAttribute("aria-pressed")==="true"'));
  await navigate(preview,'/?contact=1','.form-card');
  assert.equal(await get('document.querySelectorAll(".contact-form").length'),0);
  await send('Page.navigate',{url:preview});
  await until(()=>get('location.hash==="#/connexion" && document.querySelectorAll(".tm-demo-accounts a").length===6'));
  await get('document.querySelector(".tm-demo-accounts a").click()');
  await until(()=>get('location.hash==="#/dashboard" && !!document.querySelector(".ops-preview-badge")'));
  const localUrl = 'http://127.0.0.1:4305';
  await send('Page.navigate',{url:localUrl+'/commerce'});
  await until(()=>get('document.querySelector(".business-page").textContent.includes("Registre des commandes")'));
  assert.equal(await get('document.documentElement.scrollWidth > innerWidth'),false, 'Commerce à 375px');
  await get('[...document.querySelectorAll("button")].find(b=>b.textContent==="Nouvelle commande").click()');
  await get('(()=>{const el=document.querySelector(".business-line select");el.value="TM10-SAUCE";el.dispatchEvent(new Event("change",{bubbles:true}));})()');
  await get('document.querySelector(".business-form").requestSubmit()');
  await until(()=>get('document.body.innerText.includes("Brouillon enregistré.")'));
  await send('Page.reload',{ignoreCache:true});
  await until(()=>get('document.querySelectorAll(".business-order").length >= 3'));
  await get('[...document.querySelector(".business-order").querySelectorAll("button")].find(b=>b.textContent==="Enregistrer la vente").click()');
  await until(()=>get('document.body.innerText.includes("Vente enregistrée. Stock mis à jour.") && document.querySelector(".business-order").innerText.includes("Vendue")'));
  if (captures) {
    const result=await send('Page.captureScreenshot',{format:'png'});
    writeFileSync(path.join(captures,'v11-commerce-mobile.png'),Buffer.from(result.result.data,'base64'));
  }
  await send('Page.navigate',{url:localUrl+'/?contact=1'});
  await until(()=>get('!!document.querySelector(".contact-form")'));
  await get(`(()=>{const form=document.querySelector(".contact-form");form.elements.name.value="Recette navigateur";form.elements.email.value="recette@example.test";form.elements.message.value="Demande valide de recette navigateur.";form.requestSubmit()})()`);
  await until(()=>get('document.body.innerText.includes("Demande enregistrée.")'));
  await send('Page.navigate',{url:localUrl+'/demandes-contact'});
  await until(()=>get('document.body.innerText.includes("recette@example.test")'));
  assert.equal(await get('document.documentElement.scrollWidth > innerWidth'),false, 'Contact à 375px');
  await send('Page.navigate',{url:localUrl+'/parametres'});
  await until(()=>get('!!document.querySelector(".tm-tabs")'));
  assert.equal(await get('document.documentElement.scrollWidth>innerWidth'),false,'Paramètres mobile');
  await get(`(()=>{const form=[...document.querySelectorAll("form")].find(f=>f.elements.organization);form.elements.organization.value="Coopérative de recette";form.requestSubmit()})()`);
  await until(()=>get('document.body.innerText.includes("Paramètres enregistrés.")'));
  await get('[...document.querySelectorAll(".tm-tabs button")].find(b=>b.textContent==="Mentions légales").click()');
  await get(`(()=>{const form=document.querySelector(".tm-workspace form");[...form.querySelectorAll("textarea")].forEach(el=>el.value="Texte validé de recette "+el.name);form.requestSubmit(form.querySelector('button[value=publish]'))})()`);
  await until(()=>get('document.body.innerText.includes("Publication du")'));
  await send('Page.navigate',{url:localUrl+'/mentions-legales'});
  await until(()=>get('document.body.innerText.includes("Texte validé de recette editeur")'));
  await get('document.querySelector(".tm-legal button").click()');
  await until(()=>get('!!document.querySelector("dialog[open]")'));
  const pdf=await send('Page.printToPDF',{printBackground:true,preferCSSPageSize:true});
  assert.equal(Buffer.from(pdf.result.data,'base64').subarray(0,4).toString(),'%PDF');
  await get('[...document.querySelectorAll("dialog button")].find(el=>el.textContent==="Fermer l’aperçu").click()');
  await send('Page.navigate',{url:localUrl+'/dashboard'});
  await until(()=>get('document.querySelector(".tm-kpis")?.textContent.includes("Chiffre d’affaires")'));
  await get('[...document.querySelectorAll(".tm-register summary")].find(el=>el.textContent.includes("Indicateurs de la période")).click()');
  await get(`(()=>{const panel=document.querySelector(".tm-register[open]");const old=URL.createObjectURL;URL.createObjectURL=blob=>{window.csvTest=blob.text();return old.call(URL,blob);};[...panel.querySelectorAll("button")].find(el=>el.textContent==="Exporter CSV").click();URL.createObjectURL=old;})()`);
  assert((await get('window.csvTest')).includes('"Indicateur";"Valeur"'));
  await get('[...document.querySelectorAll(".tm-register[open] button")].find(el=>el.textContent==="Aperçu").click()');
  await until(()=>get('document.querySelector("dialog[open]")?.textContent.includes("fiche")'));
  await get('[...document.querySelectorAll("dialog button")].find(el=>el.textContent==="Fermer l’aperçu").click()');
  for (const file of ['tomato-logo.svg','tomato-32.png','tomato-180.png','tomato.ico']) {
    assert(await get(`fetch('/assets/images/${file}').then(response=>response.ok)`),file);
  }
  await send('Page.navigate',{url:localUrl+'/parametres'});
  await until(()=>get('!!document.querySelector(".tm-tabs")'));
  await get(`(()=>{const form=[...document.querySelectorAll("form")].find(f=>f.elements.tiktok);form.elements.tiktok.value="https://www.tiktok.com/@recette";form.requestSubmit()})()`);
  await until(()=>get('document.body.innerText.includes("Paramètres enregistrés.")'));
  await send('Page.navigate',{url:localUrl+'/?contact=1'});
  await until(()=>get('document.querySelector(".social-list a")?.getAttribute("aria-label")==="TikTok"'));
  assert.equal(await get('document.querySelectorAll(".social-list a").length'),1);
  assert.deepEqual(exceptions, [], 'Exceptions JavaScript non interceptées');
  assert.deepEqual(serverErrors, [], 'Erreurs HTTP 5xx');
  console.log('OK : régression V10/V11, 8 largeurs, commande, vente, contact transmis au registre, accès local et Pages, paramètres, publication légale, PDF et CSV, aucune exception ni HTTP 5xx.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{ws?.close();browser?.kill();api.kill();staticServer.kill();setTimeout(()=>rmSync(workspace,{recursive:true,force:true}),500)});
