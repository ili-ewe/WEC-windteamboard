/* ============ shell: header, views, settings ============ */
function popView(m){window.open(location.href.split('#')[0]+'#v='+m,'wpp_'+m,'width=1300,height=900')}
function goView(m){view={mode:m};render();window.scrollTo(0,0)}
function csNewCount(){return (typeof csItems!=='undefined'?csItems:[]).filter(i=>i.status==='new').length}
function topbar(){
  const P=state.profile;
  const tab=(m,label,extra)=>h('button',{class:'tab'+(view.mode===m?' on':''),onclick:()=>goView(m)},label,extra,
    h('span',{class:'pop',title:'Open in its own window',onclick:e=>{e.stopPropagation();popView(m)}},'⧉'));
  const tabs=h('div',{class:'tabs'},
    tab('home','Home'),tab('planning','Planning'),tab('teamboard','Teamboard'),tab('apps','Apps',aepUpdateCount()?h('span',{class:'badge2'},'1'):null),
    tab('cs','Customer support',csNewCount()?h('span',{class:'badge2'},String(csNewCount())):null),
    openTabs.filter(id=>proj(id)).map(id=>h('button',{class:'tab'+(view.mode==='project'&&view.id===id?' on':''),onclick:()=>{view={mode:'project',id};render()}},
      proj(id).name,h('span',{class:'x',title:'Close tab',onclick:e=>{e.stopPropagation();openTabs=openTabs.filter(x=>x!==id);if(view.id===id)view={mode:'home'};render()}},'✕'))));
  const brand=h('div',{class:'brand'});
  brand.innerHTML=WCCLOGO+'<small></small>';
  const sm=brand.querySelector('small');
  sm.append('Wind Park Projects · ');
  const cs=(P.countries||[]).filter(c=>state.countries[c]);
  if(cs.length){
    const sel=h('select',{class:'ctysel',title:'Country',onchange:e=>{if(e.target.value==='__add'||e.target.value==='__del'){e.target.value=P.current;settingsModal('countries')}else switchCountry(e.target.value)}},
      cs.map(c=>h('option',{value:c},nameOfCountry(c))),h('option',{value:'__add'},'+ Add country…'),cs.length>1&&h('option',{value:'__del'},'− Remove a country…'));
    sel.value=P.current;sm.append(sel);
  }
  if(P.user)sm.append(h('button',{class:'userchip',title:'Your profile',onclick:()=>settingsModal('profile')},userLabel()));
  const pend=typeof tbPending==='function'?tbPending():0;
  const gear=h('button',{class:'theme gear',title:'Settings',onclick:()=>settingsModal()},'⚙');
  return h('div',{class:'top'},brand,tabs,h('div',{class:'tright'},
    h('div',{class:'trow'},pend?h('button',{class:'theme pend',title:'Hours waiting to be sent to the Teamboard',onclick:tbSubmitModal},pend+' '+tr('pending')):null,
      h('button',{class:'theme lang',title:'Switch language',onclick:()=>setLang(LANG==='ro'?'en':'ro')},h('b',{class:LANG==='en'?'on':''},'EN'),' | ',h('b',{class:LANG==='ro'?'on':''},'RO')),
      h('button',{class:'theme',title:'Switch light / dark',onclick:toggleTheme},theme==='dark'?'☀ Light':'☾ Dark')),
    h('div',{class:'trow'},gear)));
}
function pageHead(title,lead,mode,extra){
  return h('div',{class:'phd'},h('div',h('h1',title),lead&&h('p',{class:'lead'},lead)),h('div',{class:'sp'}),extra,
    !poppedV&&h('button',{class:'btn soft sm',title:'Open in its own window',onclick:()=>popView(mode)},'⧉ Pop out'));
}
/* ---------- Settings ---------- */
function settingsModal(tab){
  tab=tab||'profile';
  const P=state.profile;
  const body=h('div',{class:'setbody'});
  const nav=h('div',{class:'setnav'});
  const tabs=[['profile','Profile'],['countries','Countries'],['files','Shared files'],['look','Themes'],['data','Data & backups'],['help','Help']];
  const draw=()=>{
    nav.innerHTML='';tabs.forEach(([k,l])=>nav.append(h('button',{class:'snav'+(tab===k?' on':''),onclick:()=>{tab=k;draw()}},l)));
    body.innerHTML='';
    ({profile:setProfile,countries:setCountries,files:setFiles,look:setLook,data:setData,help:setHelp})[tab](body,draw);
    trTree(body);
  };
  const m=modal('Settings',h('div',{class:'setwrap'},nav,body),[h('button',{class:'btn',onclick:()=>{closeModal();render()}},'Done')]);m.classList.add('wide');
  draw();
}
function setProfile(b,draw){
  const P=state.profile;
  const me=userObj();
  b.append(h('h3','Who you are'),h('div',{class:'wzusers sm'},h('div',{class:'wzuser on',style:'cursor:default'},h('b',P.user||'-'),h('span',me?me.name:''))),
    h('h3','Name shown next to the country'),
    h('div',{class:'row'},['code','name'].map(k=>h('button',{class:'btn sm'+(P.label===k?'':' soft'),onclick:()=>{P.label=k;save();draw()}},k==='code'?'Short code ('+(P.user||'BAGE')+')':'Full name'))),
    h('h3','Language'),h('div',{class:'row'},h('button',{class:'btn sm'+(LANG==='en'?'':' soft'),onclick:()=>{setLang('en');draw()}},'English'),h('button',{class:'btn sm'+(LANG==='ro'?'':' soft'),onclick:()=>{setLang('ro');draw()}},'Română')));
}
function setCountries(b,draw){
  const P=state.profile;
  b.append(h('h3','Your countries'));
  (P.countries||[]).forEach(c=>{
    const n=(state.countries[c]||{projects:[]}).projects.length;
    b.append(h('div',{class:'cty'},h('b',nameOfCountry(c)),h('span',{class:'chip'},n+' '+tr('projects')),h('span',{class:'sp'}),
      c!==P.current&&h('button',{class:'btn soft sm',onclick:()=>{closeModal();switchCountry(c)}},'Open'),
      h('button',{class:'btn soft sm',onclick:()=>{downloadJSON(exportCountry(c),'wcc-'+c+'-'+new Date().toISOString().slice(0,10)+'.json');toast('Country file saved to Downloads')}},'Export .json'),
      h('button',{class:'btn soft sm',onclick:()=>deleteCountry(c)},'Remove')));
  });
  const addSel=h('select',{class:'ctysel dark'},h('option',{value:''},'Add a country…'),
    COUNTRY_LIST.filter(x=>!(P.countries||[]).includes(x[0])).map(x=>h('option',{value:x[0]},x[1])),h('option',{value:'__new'},'Other country (type a name)…'));
  addSel.onchange=()=>{
    let c=addSel.value;if(!c)return;
    if(c==='__new'){const nm=prompt('Name of the country');if(!nm)return;c=nm.trim().toUpperCase().replace(/[^A-Z]/g,'').slice(0,3)||'XX';COUNTRY_LIST.push([c,nm.trim()]);state.profile.names=Object.assign(state.profile.names||{},{[c]:nm.trim()})}
    addCountryTo(c);save();draw();render();
  };
  b.append(h('h3','Add a country'),h('div',{class:'row'},addSel,
    h('label',{class:'btn soft sm'},'Add country through .json file',h('input',{type:'file',accept:'.json',style:'display:none',onchange:e=>{const f=e.target.files[0];e.target.value='';if(f)importCountryFile(f,()=>draw())}}))),
    h('p',{class:'small'},'A .json country file comes from “Export .json” on someone else’s app. If the country is already in your app you can choose to add only the new projects, replace everything, or cancel.'));
}
function setFiles(b,draw){
  const P=state.profile;
  const tb=h('input',{class:'tbin',value:P.paths.tb,spellcheck:'false'}),cs=h('input',{class:'tbin',value:P.paths.cs,spellcheck:'false'});
  const msg=h('div',{class:'tbmsg'});
  b.append(h('h3','Teamboard data file'),tb,h('h3','Customer support file'),cs,
    h('div',{class:'row'},h('button',{class:'btn',onclick:async()=>{
      P.paths.tb=tb.value.trim().replace(/^"|"$/g,'');P.paths.cs=cs.value.trim().replace(/^"|"$/g,'');state.board.path=P.paths.tb;save();
      msg.textContent=tr('Checking…');msg.className='tbmsg';
      await tbLoad();let t=tbInfo?tr('Teamboard connected'):'Teamboard: '+tbErr;
      let ok=!!tbInfo;
      try{const r=await tbApi('/api/cs/info',{path:P.paths.cs});t+='  ·  '+(r.ok?tr('Customer support connected'):'Customer support: '+r.error);ok=ok&&r.ok}catch(e){t+=' · Customer support: not reachable'}
      msg.textContent=t;msg.className='tbmsg '+(ok?'ok':'bad');
    }},'Save and test'),
    h('button',{class:'btn soft',onclick:async()=>{
      const r=await tbApi('/api/cs/create',{path:cs.value.trim()});
      msg.textContent=r.ok?(r.existed?tr('The file already exists, nothing was changed.'):tr('Customer support file created.')):r.error;msg.className='tbmsg '+(r.ok?'ok':'bad');
    }},'Create customer support file'),msg),
    h('h3','Hours on the Teamboard'),
    h('label',{class:'chk'},h('input',{type:'checkbox',checked:!!P.autoSubmit,onchange:e=>{P.autoSubmit=e.target.checked;save()}}),
      h('span','Send my new hours to the Teamboard automatically when the file is reachable (otherwise they wait until you press Submit)')),
    h('p',{class:'small'},'Hours you log while the H: drive or VPN is not available stay on this computer and are counted in the “pending” counter in the header. Nothing is lost.'),
    h('button',{class:'btn soft sm',onclick:()=>{closeModal();tbSettings()}},'Teamboard project links…'),
    h('h3','windPRO AEP series'),aepPathsBlock());
}
function palTile(mode,i,p,on,draw){
  const v=p.v;
  const t=h('button',{class:'paltile'+(on?' on':''),title:p.name,onclick:()=>{pickPal(mode,i+1);draw()},
    style:'--pb:'+v['--bg']+';--pc:'+v['--card']+';--pt:'+v['--top']+';--pk:'+v['--cover']+';--pn:'+v['--btn']+';--pe:'+v['--edge']+';--pl:'+v['--logo']+';--ptc:'+(mode==='dark'?'#F2EFFC':'#2B2547')},
    h('div',{class:'pth'},h('b','WCC')),
    h('div',{class:'ptb'},[0,1].map(()=>h('div',{class:'ptc'},h('div',{class:'ptv'}),h('div',{class:'ptl'})))),
    h('span',{class:'ptn'},(i+1)+' · '+p.name),on&&h('span',{class:'ptok'},'✓'));
  return t;
}
function setLook(b,draw){
  const cur={light:curPal('light').n,dark:curPal('dark').n};
  b.append(h('p',{class:'small'},'Pick a theme. Your choice is kept for you. Use the ☾ Dark / ☀ Light button in the header to switch between the light and the dark side.'));
  [['light','Light themes'],['dark','Dark themes']].forEach(([mode,title])=>{
    b.append(h('h3',title+(theme===mode?'  ·  in use':'')),
      h('div',{class:'palgrid'},PALS[mode].map((p,i)=>palTile(mode,i,p,cur[mode]===i+1,draw))));
  });
}
function setData(b,draw){
  const stat=h('div',{class:'tbmsg'});
  b.append(h('h3','Your own copy'),localExplainer(),h('h3','Backups'),
    h('p',{class:'small'},'The app keeps a daily automatic backup of your data (last 14 days), once a day from 14:00 also ONE full-backup file you can restore with “Restore backup”, and a backup before every update and before a country is replaced or removed.'),
    h('div',{class:'row'},h('button',{class:'btn',onclick:exportBackup},'Save a full backup (.json)'),
      h('label',{class:'btn soft'},'Restore backup',h('input',{type:'file',accept:'.json',style:'display:none',onchange:importBackup})),
      h('label',{class:'btn soft',title:'Projects of a country, Planning, settings or a full backup'},'Restore one .json file…',h('input',{type:'file',accept:'.json',style:'display:none',onchange:restoreAnyJson})),
      h('button',{class:'btn soft',onclick:async()=>{const r=await fetch('/api/where',{headers:{'X-App':'1'}}).then(x=>x.json()).catch(()=>null);
        if(!r){stat.textContent='Not available';return}await tbApi('/api/open',{path:r.data})}},'Open my data folder')),stat,
    h('div',{class:'small datahelp'},
      h('p','Which button? A .json file is a small text file in which the app writes down your work.'),
      h('ul',{},
        h('li',h('b','Save a full backup'),' makes ONE file with everything. Keep it somewhere safe.'),
        h('li',h('b','Restore backup'),' loads such a full file and replaces everything.'),
        h('li',h('b','Restore one .json file…'),' loads one single piece: the projects of a country (for example RO.json), your Planning (planning.json) or your settings and templates (profile.json). The app recognises which one it is.'),
        h('li',h('b','Open my data folder'),' shows the files and the daily copies in the backups folder (last 14 days).'))),
    h('h3','About'),h('p',{class:'small'},'WCC app · data format version '+state.v+(typeof APP_VERSION!=='undefined'?' · app version '+APP_VERSION:'')));
}
function setHelp(b){
  b.append(h('h3','Help'),h('div',{class:'row'},h('button',{class:'btn',onclick:()=>{closeModal();manualModal()}},'Open the manual'),
    h('button',{class:'btn soft',onclick:()=>{closeModal();walkthrough(true)}},'Show the walk-through again')));
}
function exportBackup(){
  const a=h('a',{href:URL.createObjectURL(new Blob([packState()],{type:'application/json'})),download:'wcc-backup-'+new Date().toISOString().slice(0,10)+'.json'});
  document.body.append(a);a.click();a.remove();toast('Backup saved to your Downloads');
}
function importBackup(e){
  const f=e.target.files[0];e.target.value='';if(!f)return;
  f.text().then(t=>{try{
    const s=JSON.parse(t);
    if(!(s.countries&&s.profile)&&!s.projects)throw 0;
    if(!confirm('Restore this backup? It replaces everything in this app (a copy of your current data is kept in the backups folder).'))return;
    if(SERVER)pushState();
    if(!s.countries){s.countries={RO:{projects:s.projects,scalers:s.scalers||[],handovers:[]}};s.profile=Object.assign(freshState().profile,{countries:['RO'],current:'RO',done:state.profile.done,user:state.profile.user});s.v=3}
    state=s;normalizeState();try{migrate()}catch(_){}save();closeModal();render();toast('Data imported');const w=document.getElementById('wiz');if(w){w.remove();setTimeout(wizard,50)}
  }catch(_){toast('That file is not a valid backup')}});
}
