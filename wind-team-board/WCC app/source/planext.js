/* ============ Planning: any Teamboard project (not only the ones on Home) + "keep your own copy" explainer ============ */
const PL_TB='tb:';
const planIsTb=id=>String(id||'').startsWith(PL_TB);
function planFindHome(id){
  for(const c of Object.values(state.countries||{})){const p=(c.projects||[]).find(x=>x.id===id);if(p)return p}
  return proj(id)||null;
}
function planPName(id){
  if(!id)return '(no project selected)';
  if(planIsTb(id)){const pid=id.slice(PL_TB.length),p=tbInfo&&tbInfo.projects.find(x=>x.id===pid);return p?p.name:((state.board.names||{})[pid]||'(Teamboard project)')}
  const p=planFindHome(id);return p?p.name:'(deleted project)';
}
function planSelect(e,after){
  const linked=new Set(state.projects.map(p=>tbPidFor(p.id)).filter(Boolean));
  const others=(tbInfo?tbInfo.projects:[]).filter(p=>p.name&&p.name.trim()&&!linked.has(p.id)).sort((a,b)=>a.name.localeCompare(b.name));
  const curTb=planIsTb(e.project)?e.project.slice(PL_TB.length):'';
  const inHome=!e.project||planIsTb(e.project)||state.projects.some(p=>p.id===e.project);
  const s=h('select',{class:'psel',onchange:ev=>{
    const v=ev.target.value;
    if(v==='__new'){ev.target.value=e.project||'';tbNewProjectModal();return}
    e.project=v;
    if(planIsTb(v)){const p=tbInfo&&tbInfo.projects.find(x=>x.id===v.slice(PL_TB.length));if(p){state.board.names=state.board.names||{};state.board.names[p.id]=p.name}}
    after()}},
    h('option',{value:''},'Select project…'),
    state.projects.map(p=>h('option',{value:p.id},p.name)),
    !inHome&&h('option',{value:e.project},planPName(e.project)),
    (others.length||curTb)&&h('optgroup',{label:tr('Other Teamboard projects (not on Home)')},
      others.map(p=>h('option',{value:PL_TB+p.id},p.name+(p.country?' · '+p.country:''))),
      curTb&&!others.some(p=>p.id===curTb)&&h('option',{value:e.project},planPName(e.project))),
    state.board.path&&h('option',{value:'__new'},tr('+ New Teamboard project…')));
  s.value=e.project||'';
  return s;
}
function planNeedTb(){
  if(state.board&&state.board.path&&!tbInfo&&!tbBusy&&!tbErr)tbLoad().then(()=>{
    if(view.mode==='planning'&&!document.getElementById('ov')){const a=document.activeElement;if(!a||!/INPUT|TEXTAREA|SELECT/.test(a.tagName))render()}});
}
/* ----- explain: keep your own copy on your own computer ----- */
function runsFromShared(p){p=String(p||'');return /^\\\\/.test(p)||/^[hH]:/.test(p)||/wind-team-board/i.test(p)}
function localExplainer(){
  const box=h('div',{class:'lx'});
  const bx=(cls,ic,t,ps)=>h('div',{class:'lxb '+cls},h('div',{class:'lxi'},ic),h('div',h('b',t),...ps.map(x=>h('p',x))));
  box.append(
    bx('master','H:','The H: drive holds the master copy',['Everyone installs from here. It is replaced every time a new version is published.','Do not work in this copy: your changes would be lost, or they would overwrite the main file for the whole team.']),
    h('div',{class:'lxa'},'⬇  “Install or update.bat” makes your own copy'),
    bx('mine','PC','Your own copy lives on your computer',['Here you are free: create projects, sections and tables, add countries, change themes and shape the app to the way you work.','Everything you create is saved as .json files in your data folder. A new version never deletes them. You can also save a backup or export a country (.json) and import it again in a newer version.']));
  const st=h('div',{class:'lxs'});box.append(st);
  if(SERVER)fetch('/api/where',{headers:{'X-App':'1'}}).then(r=>r.json()).then(r=>{
    if(!r||!r.app)return;
    const bad=runsFromShared(r.app);
    st.className='lxs '+(bad?'bad':'ok');
    st.textContent=(bad?tr('⚠ This copy runs from the shared drive: '):tr('✓ This copy is on your computer: '))+r.app+(bad?'  —  '+tr('close it and install it on your own computer first.'):'');
  }).catch(()=>{});
  return box;
}
(function netWarn(){
  if(!SERVER||typeof popped!=='undefined'&&(popped||poppedV||poppedApp))return;
  setTimeout(()=>fetch('/api/where',{headers:{'X-App':'1'}}).then(r=>r.json()).then(r=>{
    if(!r||!runsFromShared(r.app)||sessionStorage.getItem('netwarn'))return;
    const b=h('div',{id:'netwarn'},h('b','⚠ '+tr('You are running the app from the shared drive.')),' '+tr('Install it on your own computer (Install or update.bat) so the main file is never overwritten.'),
      h('button',{class:'btn sm',onclick:()=>{try{sessionStorage.setItem('netwarn','1')}catch(e){}b.remove()}},'OK'));
    document.body.append(b);
  }).catch(()=>{}),1500);
})();

/* ============ connection watch: the local server may stop while the PC sleeps ============ */
let connBad=0,connBar=null;
function connShow(){
  if(connBar)return;
  connBar=h('div',{id:'netwarn'},h('b','⚠ '+tr('Lost contact with the app.')),' '+tr('Trying again… If this stays, your data is safe: close this window and open WCC app from its shortcut.'),
    h('button',{class:'btn sm',onclick:()=>{wccPing()}},tr('Try now')));
  document.body.append(connBar);
}
function connOk(){
  const was=connBad>=3;connBad=0;
  if(connBar){connBar.remove();connBar=null}
  if(was&&typeof tbFrame!=='undefined'&&tbFrame&&view.mode==='teamboard'){tbFrame.src=tbFrame.src.replace(/&t=\d+/,'&t='+Date.now())}
}
function wccPing(){
  return fetch('/api/ping',{headers:{'X-App':'1'}}).then(r=>{if(!r.ok)throw 0;connOk()}).catch(()=>{connBad++;if(connBad>=3)connShow()});
}

/* ============ Apps tab: Scaler, Handovers, windPRO AEP series ============ */
function mountApps(){if(!poppedApp)aepCheck()}
function aepCfg(){const P=state.profile;P.aep=P.aep||{src:'',app:''};return P.aep}
let aepInfo=null,aepErr='',aepHolder=null,aepMsg='',aepWatch=0;
async function aepCheck(){
  if(typeof SERVER==='undefined'||!SERVER)return;
  const c=aepCfg(),was=aepInfo&&aepInfo.newer;
  try{aepInfo=await tbApi('/api/aep/info',{src:c.src,app:c.app});aepErr=''}catch(e){aepInfo=null;aepErr=String(e&&e.message||e)}
  const now=aepInfo&&aepInfo.newer;
  if(now!==was&&!document.getElementById('ov')&&view.mode!=='apps'){const a=document.activeElement;if(!(a&&(a.isContentEditable||a.tagName==='INPUT'||a.tagName==='TEXTAREA')))render()}
  aepDraw();
}
function aepUpdateCount(){return aepInfo&&aepInfo.newer?1:0}
function aepIconSvg(){
  const t=(x,y,H,r,a)=>{const hy=y-H;let b='';for(let i=0;i<3;i++){const an=(a+i*120)*Math.PI/180;b+=`<line x1="${x}" y1="${hy}" x2="${(x+r*Math.sin(an)).toFixed(1)}" y2="${(hy-r*Math.cos(an)).toFixed(1)}"/>`}
    return `<line x1="${x}" y1="${y}" x2="${x}" y2="${hy}"/>${b}<circle cx="${x}" cy="${hy}" r="1.4" fill="currentColor" stroke="none"/>`};
  return '<svg viewBox="0 0 64 48" width="64" height="48" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'
    +t(14,44,19,10,15)+t(33,44,27,13,75)+t(52,44,17,9,40)+'<path d="M2 45h60" stroke-width="1.3"/>'
    +'<g transform="translate(46 0) scale(.7)" stroke-width="2.1"><path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"/><path d="M9.6 4.6A2 2 0 1 1 11 8H2"/></g></svg>';
}
const APP_ICONS={
  scaler:'<svg viewBox="0 0 48 48" width="48" height="48" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M8 14h32M8 24h32M8 34h32"/><circle cx="17" cy="14" r="4" fill="var(--card)"/><circle cx="31" cy="24" r="4" fill="var(--card)"/><circle cx="22" cy="34" r="4" fill="var(--card)"/></svg>',
  handover:'<svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">'+((APPS.find(a=>a.id==='handover')||{}).icon||'').replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'')+'</svg>'
};
function appCard(icon,name,desc,body){
  const ic=h('div',{class:'apic'});ic.innerHTML=icon;
  return h('div',{class:'appcard'},ic,h('div',{class:'apbody'},h('h3',name),h('p',{class:'apdesc'},desc),body));
}
function appsView(){
  const wrap=h('div',{class:'appstab'});
  wrap.append(pageHead('Apps','Small tools that belong with the WCC app.','apps'));
  const grid=h('div',{class:'appgrid'});
  grid.append(
    appCard(APP_ICONS.scaler,'Scaler','Calibrate the scaling factor: find the value that brings the windPRO AEP to the reference.',h('div',{class:'row'},h('button',{class:'btn',onclick:()=>scalerModal()},'Open'))),
    appCard(APP_ICONS.handover,'Handovers','Prepare a handover for a colleague, or receive one and adopt the tasks into your Planning.',h('div',{class:'row'},h('button',{class:'btn',onclick:()=>handoverModal()},'Open'))));
  aepHolder=h('div',{class:'aepbody'});
  grid.append(appCard(aepIconSvg(),'windPRO AEP series','Separate program for AEP series from windPRO time series. It installs on your own computer; the master copy with the installers stays on H:.',aepHolder));
  wrap.append(grid);
  aepDraw();aepCheck();
  return wrap;
}
function aepDraw(){
  if(!aepHolder||!document.body.contains(aepHolder))return;
  const c=aepCfg(),i=aepInfo,b=[];
  if(typeof SERVER==='undefined'||!SERVER){aepHolder.replaceChildren(h('p',{class:'small'},'Available in the installed app only (not in a plain browser file).'));return}
  const chips=h('div',{class:'row'});
  if(!i){chips.append(h('span',{class:'chip'},aepErr?'Could not check: '+aepErr:'Checking…'))}
  else{
    const ins=i.installed||{},src=i.source||{};
    chips.append(h('span',{class:'chip '+(ins.found?'ok':'warn')},ins.found?('Installed'+(ins.version?' '+ins.version:'')):'Not installed'));
    if(src.ok)chips.append(h('span',{class:'chip'},'On the master folder: '+src.version));
    else if(src.set)chips.append(h('span',{class:'chip warn',title:src.error||''},'Master folder: '+(src.error||'not reachable')));
    else chips.append(h('span',{class:'chip warn'},'Master folder not set'));
    if(i.newer)chips.append(h('span',{class:'chip warn'},'New version '+src.version+' available (you have '+ins.version+')'));
  }
  const btns=h('div',{class:'row'});
  const run=async(what)=>{
    try{const r=await tbApi('/api/aep/run',{what,src:c.src,app:c.app});
      if(r.ok){aepMsg=what==='open'?'Opening…':'The installer is open. Follow it, then come back here: this page re-checks by itself.';aepWatch=Date.now()+10*60000}
      else aepMsg=r.error||'Could not start it'}catch(e){aepMsg=String(e&&e.message||e)}
    aepDraw();
  };
  if(i){
    const ins=i.installed||{},src=i.source||{};
    if(ins.found)btns.append(h('button',{class:'btn',onclick:()=>run('open')},'Open'));
    if(i.newer)btns.append(h('button',{class:'btn',onclick:()=>{if(confirm('Run the installer for version '+src.version+'? It installs over your current copy; your settings are kept.'))run('install')}},'Update to '+src.version));
    if(!ins.found&&src.ok)btns.append(h('button',{class:'btn',onclick:()=>run('install')},'Install '+src.version));
  }
  btns.append(h('button',{class:'btn soft sm',title:'Folders',onclick:aepPathsModal},'⚙ Folders'),h('button',{class:'btn soft sm',title:'Check again',onclick:()=>{aepMsg='';aepCheck()}},'↻ Check'));
  b.push(chips,btns);
  if(i&&!(i.installed||{}).found&&!(i.source||{}).ok)b.push(h('p',{class:'small'},'Set the master folder (the H: folder that holds the Setup.exe files) under ⚙ Folders.'));
  if(i&&(i.installed||{}).found&&!(i.installed||{}).version)b.push(h('p',{class:'small'},'Version of your copy unknown (it was not found in Windows), so update checks are off.'));
  if(aepMsg)b.push(h('p',{class:'small'},aepMsg));
  aepHolder.replaceChildren(...b);trTree(aepHolder);
}
function aepPathsBlock(after){
  const c=aepCfg();
  const src=h('input',{class:'tbin',value:c.src||'',spellcheck:'false',placeholder:'H:\\…\\WindPRO AEP series'});
  const app=h('input',{class:'tbin',value:c.app||'',spellcheck:'false',placeholder:'(automatic) where you installed it'});
  const msg=h('div',{class:'tbmsg'});
  return h('div',{class:'aepset'},
    h('div',{class:'small'},'Master folder (on the H: drive): the shared folder with the Setup.exe files; new versions are added there. The app only reads it.'),src,
    h('div',{class:'small'},'Your installation folder (local, on your own computer, like the app itself): leave empty to find it automatically; fill it in only if you installed it somewhere unusual.'),app,
    h('div',{class:'row'},h('button',{class:'btn',onclick:async()=>{
      c.src=src.value.trim().replace(/^"|"$/g,'');c.app=app.value.trim().replace(/^"|"$/g,'');save();
      msg.textContent=tr('Checking…');msg.className='tbmsg';await aepCheck();
      const i=aepInfo;if(!i){msg.textContent='Could not check';msg.className='tbmsg bad';return}
      const p=[];p.push(i.source.ok?'Master: version '+i.source.version:'Master: '+(i.source.set?i.source.error:'not set'));
      p.push(i.installed.found?'Installed: '+(i.installed.version||'version unknown')+' ('+i.installed.dir+')':'Not installed'+(i.installed.error?' ('+i.installed.error+')':''));
      msg.textContent=p.join('  ·  ');msg.className='tbmsg '+(i.source.ok?'ok':'bad');if(after)after();
    }},'Save and check'),msg));
}
function aepPathsModal(){modal('windPRO AEP series: folders',aepPathsBlock(),[h('button',{class:'btn',onclick:()=>{closeModal();render()}},'Done')])}
addEventListener('focus',()=>{if(aepWatch&&Date.now()<aepWatch)aepCheck()});

/* ============ paste a screenshot as the project photo (Ctrl+V) ============ */
document.addEventListener('paste',e=>{
  const a=document.activeElement;
  if(a&&(a.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)))return;
  if(document.getElementById('ov'))return;
  const f=[...((e.clipboardData&&e.clipboardData.files)||[])].find(x=>/^image\//.test(x.type));
  if(!f)return;
  let p=null;
  if(view.mode==='project')p=state.projects.find(x=>x.id===view.id);
  else if(view.mode==='home'){const c=document.querySelector('.pcard[data-pid]:hover');if(c)p=state.projects.find(x=>x.id===c.dataset.pid)}
  if(!p){if(view.mode==='home'){e.preventDefault();toast('Hover over a project card, then press Ctrl+V')}return}
  e.preventDefault();
  const img=new Image(),url=URL.createObjectURL(f);
  img.onload=()=>{const k=Math.min(1,1600/Math.max(img.width,img.height)),cv=document.createElement('canvas');
    cv.width=Math.round(img.width*k);cv.height=Math.round(img.height*k);cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
    p.photo=cv.toDataURL('image/jpeg',.85);URL.revokeObjectURL(url);touch(p);render();toast('Photo set for '+p.name)};
  img.onerror=()=>toast('Could not read that image');
  img.src=url;
});

/* version, bottom-right corner */
(function(){const v=document.createElement('div');v.id='wccver';v.textContent='WCC app v'+WCC_VERSION;v.title='Version '+WCC_VERSION;document.body.appendChild(v)})();

/* ============ live translation (Customer support) ============
   Uses the translator built into Edge/Chrome: it runs on this computer, nothing is sent anywhere.
   If the browser has none, a button opens Bing Translator on request (that sends the text to Microsoft). */
const csTrCache={};
async function wccTranslate(text,target){
  if(!('Translator' in self))throw new Error('none');
  const other=target==='en'?'ro':'en';let src=other;
  try{if('LanguageDetector' in self){const d=await LanguageDetector.create();const r=await d.detect(text);if(r&&r[0]&&(r[0].detectedLanguage==='ro'||r[0].detectedLanguage==='en'))src=r[0].detectedLanguage}}catch(_){}
  if(src===target)return{text,same:true};
  const av=await Translator.availability({sourceLanguage:src,targetLanguage:target});
  if(av==='unavailable')throw new Error('pair');
  const t=await Translator.create({sourceLanguage:src,targetLanguage:target});
  return{text:await t.translate(text),src};
}
function csTrans(text,key){
  const box=h('div',{class:'cstr'});
  if(!text||!text.trim())return box;
  const draw=()=>{
    box.innerHTML='';
    const c=csTrCache[key];
    const go=lang=>async()=>{
      const m=h('span',{class:'small'},tr('Translating…'));box.append(m);
      try{const r=await wccTranslate(text,lang);csTrCache[key]={lang,r};}
      catch(e){csTrCache[key]={lang,err:e.message}}
      draw();
    };
    if(c&&c.r){
      box.append(h('div',{class:'cstrout'},h('div',{class:'small'},'🌐 '+(c.r.same?tr('Already in this language'):(c.lang==='en'?'English':'Română'))),
        h('p',{class:'cstext'},c.r.text)),h('button',{class:'btn soft sm',onclick:()=>{delete csTrCache[key];draw()}},tr('Hide translation')));
      return;
    }
    box.append(h('button',{class:'btn soft sm',title:tr('Translates on this computer'),onclick:go('en')},'🌐 English'),
      h('button',{class:'btn soft sm',onclick:go('ro')},'🌐 Română'));
    if(c&&c.err){
      const q=encodeURIComponent(text.slice(0,4000));
      box.append(h('div',{class:'small'},tr('This browser has no built-in translator for that language.')+' ',
        h('a',{href:'https://www.bing.com/translator?from=auto&to='+(c.lang||'en')+'&text='+q,target:'_blank',rel:'noopener',
          onclick:e=>{if(!confirm(tr('This sends the text to Bing Translator (Microsoft). Continue?')))e.preventDefault()}},tr('Open in Bing Translator'))));
    }
  };
  draw();return box;
}

/* ============ restore a single .json file (profile, planning, country, full backup) ============ */
function restoreAnyJson(e){
  const f=e.target.files[0];e.target.value='';if(!f)return;
  f.text().then(t=>{
    let o;try{o=JSON.parse(t)}catch(_){toast('That file is not valid JSON');return}
    if(!o||typeof o!=='object'){toast('That file is not from this app');return}
    if(o.format==='wcc-country'&&o.code&&Array.isArray(o.projects)){importCountryFile(f,()=>{render()});return}
    if(o.countries&&o.profile){importBackup({target:{files:[f],value:''}});return}
    if(Array.isArray(o.entries)&&!o.profile){
      if(!confirm('Restore Planning from this file? It replaces your current Planning entries ('+((state.planning&&state.planning.entries||[]).length)+' now, '+o.entries.length+' in the file). A copy of the current data is kept in the backups folder.'))return;
      if(SERVER)pushState();
      state.planning=o;save();render();toast('Planning restored');return;
    }
    if(o.profile&&!o.countries){
      if(!confirm('Restore your settings (user, theme, templates, shared-file paths, AEP folder, project links) from this file? Your projects and Planning are not changed.'))return;
      if(SERVER)pushState();
      const keep={countries:state.profile.countries,current:state.profile.current,done:true};
      state.profile=Object.assign({},state.profile,o.profile,keep);
      if(o.board)state.board=Object.assign({},state.board,o.board);
      normalizeState();save();render();toast('Settings restored');return;
    }
    toast('That file is not from this app');
  });
}
