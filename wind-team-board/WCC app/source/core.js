/* ============ countries, profile, appearance ============ */
const RO_SEED_PROJECTS=__RO_SEED__;
const TPL_TABLES=__TPL__;
const allProjects=()=>Object.values(state.countries).flatMap(c=>c.projects||[]);
function projAny(id){return state.projects.find(p=>p.id===id)||allProjects().find(p=>p.id===id)}
function countryOfProject(id){return Object.keys(state.countries).find(c=>(state.countries[c].projects||[]).some(p=>p.id===id))||''}
function userObj(){return WCC_USERS.find(u=>u.code===state.profile.user)||null}
function userLabel(){const u=userObj();if(!u)return '';return state.profile.label==='name'?u.name:u.code}
function seedRO(){
  const keep=state;MIGQ=true;
  state={v:0,projects:JSON.parse(JSON.stringify(RO_SEED_PROJECTS)),planning:{entries:[]},board:{}};
  try{migrate()}catch(e){}
  const out=state.projects;state=keep;MIGQ=false;return out;
}
function ensureCountry(code){
  if(state.countries[code])return;
  state.countries[code]={projects:code==='RO'?seedRO():[],scalers:[],handovers:[],devTpl:1};
}
function switchCountry(code){
  if(!state.countries[code])return;
  const c=state.profile.current;
  if(state.countries[c]){state.countries[c].projects=state.projects;state.countries[c].scalers=state.scalers;state.countries[c].handovers=state.handovers}
  state.profile.current=code;bindCountry();
  try{migrate()}catch(e){}
  openTabs=[];view={mode:'home'};save();render();
}
function addCountryTo(code){
  ensureCountry(code);
  if(!state.profile.countries.includes(code))state.profile.countries.push(code);
}
/* ---------- export / import / delete a country ---------- */
function exportCountry(code,only){
  const c=state.countries[code];if(!c)return;
  const projects=only?c.projects.filter(p=>only.includes(p.id)):c.projects;
  const body={format:'wcc-country',code,name:countryName(code),exportedBy:userLabel(),exportedAt:new Date().toISOString(),
    projects,scalers:(c.scalers||[]).filter(s=>!only||only.includes(s.project)),handovers:(c.handovers||[]).filter(x=>!only||only.includes(x.project))};
  return body;
}
function downloadJSON(obj,name){
  const a=h('a',{href:URL.createObjectURL(new Blob([JSON.stringify(obj)],{type:'application/json'})),download:name});
  document.body.append(a);a.click();a.remove();
}
function importCountryFile(file,done){
  const rd=new FileReader();
  rd.onload=()=>{
    let o;try{o=JSON.parse(rd.result)}catch(e){toast('That file could not be read');return}
    if(!o||o.format!=='wcc-country'||!o.code||!Array.isArray(o.projects)){toast('That is not a country file from this app');return}
    const code=String(o.code).toUpperCase().replace(/[^A-Z0-9_-]/g,'').slice(0,12)||'XX';
    const have=state.countries[code];
    const apply=mode=>{
      if(!have||mode==='replace'){state.countries[code]={projects:o.projects,scalers:o.scalers||[],handovers:o.handovers||[]}}
      else if(mode==='merge'){
        const c=state.countries[code];
        o.projects.forEach(p=>{if(!c.projects.some(x=>x.id===p.id))c.projects.push(p)});
        (o.scalers||[]).forEach(s=>{if(!c.scalers.some(x=>x.id===s.id))c.scalers.push(s)});
        (o.handovers||[]).forEach(x=>{if(!c.handovers.some(y=>y.id===x.id))c.handovers.push(x)});
      }
      if(!state.profile.countries.includes(code))state.profile.countries.push(code);
      if(code===state.profile.current)bindCountry();
      if(!COUNTRY_LIST.some(x=>x[0]===code)&&o.name)COUNTRY_LIST.push([code,o.name]);
      state.profile.names=Object.assign(state.profile.names||{},{[code]:o.name||code});
      save();closeModal();render();
      toast((have?'Country updated: ':'Country added: ')+(o.name||code)+' · '+o.projects.length+' '+tr('projects'));
      if(done)done(code);
    };
    if(!have){apply('replace');return}
    modal('Country already exists',[h('p',(o.name||code)+' is already in your app. What should happen with the projects in this file?'),
      h('p',{class:'small'},'A backup of your current data is made automatically before anything changes.')],
      [h('button',{class:'btn soft',onclick:()=>apply('merge')},'Add only new projects'),
       h('button',{class:'btn',onclick:()=>apply('replace')},'Replace everything for this country'),
       h('button',{class:'btn soft',onclick:closeModal},'Cancel')],true);
  };
  rd.readAsText(file);
}
function deleteCountry(code){
  const n=(state.countries[code]||{projects:[]}).projects.length;
  if((state.profile.countries||[]).length<2){toast('Keep at least one country. Add another one first.');return}
  if(!confirm('Remove '+countryName(code)+' from this app? Its '+n+' projects are moved to a backup folder and can be restored by adding the country again from the .json file.'))return;
  if(state.profile.current===code){
    const other=state.profile.countries.find(c=>c!==code&&state.countries[c]);
    state.profile.current=other;bindCountry();openTabs=[];view={mode:'home'};
  }
  delete state.countries[code];
  state.profile.countries=state.profile.countries.filter(c=>c!==code);
  save();closeModal();render();toast('Country removed');
}
function nameOfCountry(c){return (state.profile.names&&state.profile.names[c])||countryName(c)}
/* ---------- appearance ---------- */
const FONTS={'Lora (default)':"'Lora','Georgia','Cambria','Times New Roman',serif",'Georgia':"Georgia,serif",'Cambria':"Cambria,Georgia,serif",
  'Segoe UI':"'Segoe UI',Tahoma,sans-serif",'Calibri':"Calibri,'Segoe UI',sans-serif",'Arial':"Arial,Helvetica,sans-serif",'Verdana':"Verdana,Geneva,sans-serif",
  'Trebuchet MS':"'Trebuchet MS',sans-serif",'Century Gothic':"'Century Gothic','Segoe UI',sans-serif",'Consolas':"Consolas,'Courier New',monospace"};
function appScope(){
  if(view.mode==='planning')return 'planning';
  if(view.mode==='project')return 'project';
  return 'home';
}
const PAL_KEYS=(()=>{const k=new Set(['--font','--ink','--card','--bg','--top-btn','--uc-bg','--uc-fg']);['light','dark'].forEach(m=>PALS[m].forEach(p=>Object.keys(p.v).forEach(x=>k.add(x))));return [...k]})();
function curPal(mode){
  const P=state.profile,list=PALS[mode],n=(P.pal&&P.pal[mode])||PAL_DEFAULT[mode];
  return {n:list[n-1]?n:PAL_DEFAULT[mode],p:list[n-1]||list[PAL_DEFAULT[mode]-1]};
}
function applyAppearance(){
  const mode=theme==='dark'?'dark':'light',c=curPal(mode),st=document.documentElement.style;
  PAL_KEYS.forEach(k=>st.removeProperty(k));
  Object.keys(c.p.v).forEach(k=>st.setProperty(k,c.p.v[k]));
  if(c.p.v['--top-fg']==='#14284B'){st.setProperty('--top-btn','rgba(255,255,255,.62)');st.setProperty('--uc-bg','rgba(255,255,255,.75)');st.setProperty('--uc-fg','#14284B')}
  document.documentElement.dataset.pal=mode[0].toUpperCase()+c.n;
  document.body.style.fontSize='';
}
function pickPal(mode,n){
  const P=state.profile;P.pal=P.pal||{};P.pal[mode]=n;save();
  const want=mode==='dark'?'dark':'light';
  if(theme!==want)toggleTheme();else render();
}
const WCCLOGO='<svg class="wl" viewBox="0 16 98 47" aria-label="WCC Eurowind Energy"><g fill="none" stroke="currentColor" stroke-width="5.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 21.5L10.3 46.5L15.5 28L20.7 46.5L26.5 21.5"/><path d="M57.9 25.6A13 13 0 1 0 57.9 42.4"/><path d="M70 25.6A13 13 0 1 1 70 42.4"/></g><g fill="none" stroke="#2E9E69" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" transform="translate(39.6 25.6) scale(.7)"><path d="M12.8 19.6A2 2 0 1 0 14 16H2"/><path d="M17.5 8a2.5 2.5 0 1 1 2 4H2"/><path d="M9.8 4.7A2 2 0 1 1 11 8H2"/></g><g fill="#2E9E69" transform="translate(79.9 34.4) scale(.74) translate(-16 -15.7)"><path d="M15.1 15.5h1.8L18 30h-4z"/><g transform="rotate(20 16 14)"><path d="M16 14 L14.9 3.2 Q16 1.4 17.1 3.2 Z"/><g transform="rotate(120 16 14)"><path d="M16 14 L14.9 3.2 Q16 1.4 17.1 3.2 Z"/></g><g transform="rotate(240 16 14)"><path d="M16 14 L14.9 3.2 Q16 1.4 17.1 3.2 Z"/></g></g><circle cx="16" cy="14" r="2.3"/></g><text x="49" y="59.5" text-anchor="middle" font-family="Segoe UI,Arial,Helvetica,sans-serif" font-weight="600" font-size="5.4" letter-spacing=".7" fill="currentColor">EUROWIND ENERGY</text></svg>';
/* ---------- artwork for the wizard ---------- */
function windScene(){
  const tur=(x,y,s,d,dl)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-3 0 L-1.6 -92 L1.6 -92 L3 0Z" fill="#F4F1FB"/><g transform="translate(0 -92)"><g class="blades" style="animation-duration:${d}s;animation-delay:${dl}s">${[0,120,240].map(r=>`<path transform="rotate(${r})" d="M-2.2 0 L0 -60 L2.2 0Z" fill="#FFFFFF"/>`).join('')}</g><circle r="4" fill="#E8E2F7"/></g></g>`;
  return `<svg class="wizart" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>
<linearGradient id="wsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ED3F5"/><stop offset=".6" stop-color="#D9EFD0"/><stop offset="1" stop-color="#EFF7D2"/></linearGradient>
<linearGradient id="wh1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8FCB8A"/><stop offset="1" stop-color="#5FAE72"/></linearGradient>
<linearGradient id="wh2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5CAE78"/><stop offset="1" stop-color="#2E8A5E"/></linearGradient></defs>
<rect width="1600" height="900" fill="url(#wsky)"/><circle cx="1280" cy="170" r="70" fill="#FFF3B8" opacity=".9"/>
<ellipse cx="300" cy="150" rx="120" ry="26" fill="#fff" opacity=".7"/><ellipse cx="380" cy="132" rx="70" ry="22" fill="#fff" opacity=".7"/><ellipse cx="900" cy="230" rx="150" ry="28" fill="#fff" opacity=".55"/>
<path d="M0 560 Q250 470 520 540 T1080 520 T1600 500 L1600 900 L0 900Z" fill="url(#wh1)"/>
${tur(330,545,1.35,7,0)}${tur(560,540,1.0,8.5,-2)}${tur(820,528,1.2,6.5,-4)}${tur(1100,524,0.85,9,-1)}${tur(1330,520,1.1,7.5,-3)}
<path d="M0 700 Q300 610 640 690 T1250 660 T1600 690 L1600 900 L0 900Z" fill="url(#wh2)"/>
<path d="M0 800 Q400 740 800 790 T1600 770 L1600 900 L0 900Z" fill="#1F6B4A" opacity=".85"/></svg>`;
}
const EUROPE_LAND=[ // coarse outlines (lon,lat), drawn in a simplified style on purpose
 [[-9.5,43],[-9.3,38.7],[-8.9,37],[-6,36.2],[-2,36.8],[0,38.7],[0.5,40.5],[3,42.3],[3.2,43.4],[6,43.1],[7.5,43.8],[9,44.4],[10.5,43.3],[12.2,41.7],[14,40.8],[15.6,40],[16.1,38.2],[15.6,38],[17.1,39],[16.5,39.7],[18.5,40.1],[16.8,41.1],[15.9,41.9],[14,42.5],[12.5,44],[12.3,45.3],[13.7,45.7],[14.5,45],[15.5,43.5],[17.5,42.8],[19.3,41.9],[19.5,40.5],[20.2,39.7],[21,38.5],[22.5,36.5],[23.5,38],[22.9,39.9],[24.5,40.9],[26.2,40.8],[28,41.9],[28.1,43.5],[28.7,44.3],[29.6,45.2],[30.2,46.2],[31.5,46.6],[33,46],[36,45.5],[38,47],[40,48],[42,50],[42,56],[34,58],[30,59.8],[28,59.6],[24,59.5],[22.5,59.2],[21.6,57.5],[21,55.5],[19.5,54.5],[18,54.8],[14.5,54],[12,54.2],[10.8,54.0],[10,55.5],[8.5,56.5],[8.1,55.5],[8.6,54],[7,53.5],[5,53],[4,51.6],[2.5,51.1],[1.5,50.2],[-1.5,49.6],[-4.5,48.4],[-1.3,46.5],[-1.5,44],[-1.8,43.4]],
 [[5,62],[5.5,60],[6,58.5],[8,58],[10.5,59.5],[11,58.8],[12,57],[12.8,55.5],[14.3,55.4],[16,56.2],[16.5,57.5],[18.5,59.5],[17.5,60.7],[17.2,62.5],[19.5,63.8],[21.5,65],[24.2,65.8],[24,66.8],[21,68.5],[20,69.5],[15,68],[12,65],[10,63.5]],
 [[-10.4,51.8],[-9.5,54],[-6.2,55.2],[-6,52.2],[-8,51.6]],
 [[-5.5,50],[-3,50.4],[1.4,51.3],[1.6,52.8],[0,53.6],[-1.5,55.3],[-2,57.5],[-3.5,58.6],[-5.7,58.4],[-6,56.5],[-4.8,55],[-3.2,54.5],[-4.5,53.3],[-3,51.6],[-5,51.6]]
];
const EUROPE_COUNTRIES={
 DE:[[6,50.8],[6.1,53.5],[7.2,53.6],[9,54.8],[10.8,54],[14.2,53.9],[14.8,51.8],[12.2,50.3],[13.8,48.9],[13,47.5],[10,47.5],[7.6,47.6],[8,49],[6.3,49.4]],
 IT:[[7,44],[7,45.9],[10,46.6],[13.7,46.5],[13.7,45.6],[12.4,44.9],[12.3,44],[14,42.5],[16,41.9],[18.5,40.2],[17.2,40.4],[16.6,39.6],[17,38.9],[16,37.9],[15.6,38.2],[15.9,39.9],[14,40.8],[12.4,41.5],[10.5,42.9],[9.5,44.2],[7.5,43.8]],
 RO:[[20.3,45.9],[21.5,46.3],[22.9,47.9],[24.9,47.7],[26.6,48.2],[27.5,47.2],[28.2,45.5],[28.7,44.7],[29.6,45.2],[29,44],[28.2,43.8],[26.5,44],[24.5,43.7],[22.7,44.2],[22.5,44.6],[21.4,44.8]],
 SE:[[13,55.4],[14.4,55.5],[16,56.2],[16.6,57.2],[16.8,58.6],[18.5,59.2],[18.9,60],[17.2,61],[17.5,62.2],[19,63.2],[21,64.6],[22,65.7],[24,66.8],[23.5,67.9],[20.3,69],[18,68.4],[15.5,66.2],[14,64.8],[12.2,63],[12,61],[11.7,59.5],[11.2,58.9],[11.9,57.7],[12.6,56.2]],
 PT:[[-9.5,42],[-8.2,42.1],[-6.9,41.9],[-6.2,41.5],[-6.9,40],[-7.3,39.1],[-7,38.2],[-7.5,37.2],[-8.9,37],[-8.9,38.4],[-9.5,38.7],[-8.8,40.2],[-8.9,41.8]],
 ES:[[-9.3,43.2],[-8,43.7],[-5,43.5],[-1.8,43.4],[0,42.8],[3.2,42.4],[3.1,41.9],[1,41.1],[0,40],[-0.3,39.4],[0,38.7],[-0.7,37.6],[-2.1,36.7],[-4.5,36.7],[-5.6,36],[-6.4,36.8],[-7.4,37.2],[-7,38.2],[-7.3,39.1],[-6.9,40],[-6.2,41.5],[-6.9,41.9],[-8.2,42.1],[-8.8,42.1]],
 DK:[[[8.1,57],[8.6,57.1],[10.4,57.6],[10.5,56.5],[10.9,56],[10.2,55.2],[9.8,54.9],[9.4,54.8],[8.7,55.5],[8.1,55.6]],[[11.1,55.7],[12.5,56.1],[12.6,55.4],[11.8,55]]],
 LV:[[21,56.1],[21.1,57.5],[21.8,57.6],[22.6,57.75],[23.3,57],[24.3,57.9],[25.5,57.9],[26.6,57.5],[28.2,56.2],[27.5,55.8],[26.5,55.6],[25.7,56.1],[24.1,56.2],[22.8,56.4]],
 PL:[[14.2,53.9],[16.5,54.5],[18.5,54.8],[19.5,54.4],[22.8,54.4],[23.5,53.9],[23.5,52.2],[24,50.8],[23,49.4],[22.6,49.1],[19,49.4],[18,50],[15.2,50.8],[14.8,51.8],[14.6,52.9]],
 FR:[[-4.7,48.4],[-1.5,48.7],[1.6,50.2],[2.5,51.1],[4.2,49.9],[6.2,49.5],[8.2,49],[7.6,47.6],[6.1,46.2],[7,45.9],[6.9,44.3],[7.5,43.8],[6.5,43.1],[3.1,43.1],[3.1,42.4],[0,42.8],[-1.8,43.4],[-1.2,45.5],[-1.2,46.1],[-2.2,47.2],[-4.5,47.8]],
 GB:[[-5.7,50],[-3,50.6],[1.4,51.1],[1.7,52.7],[0.3,53.5],[-0.2,54.5],[-1.6,55.6],[-2.2,56.4],[-1.8,57.6],[-3.3,58.6],[-5,58.6],[-6.2,57.5],[-5.6,56],[-4.9,55],[-3.1,54.8],[-3.4,53.4],[-4.6,53.3],[-4.2,52.4],[-5.1,51.8],[-3.2,51.4],[-4.2,51.1]],
 SK:[[16.9,48],[17.2,48.9],[18.8,49.5],[19.8,49.2],[21,49.4],[22.5,49.1],[22.1,48.4],[20.2,48.2],[18.7,47.9],[17.7,47.8]],
 HU:[[16.1,46.9],[16.5,47.9],[17.5,47.8],[18.8,47.8],[20.5,48.5],[22.2,48.4],[22.9,47.9],[21.5,46.3],[20.3,46.1],[18.8,45.9],[17.5,46],[16.5,46.5]],
 FI:[[21.5,60.5],[23,59.9],[27,60.5],[30,61.5],[31.5,62.9],[29.7,64.5],[30.1,66],[29,68.5],[28.5,69.3],[27,70],[25,68.7],[24,66.2],[25.5,65],[24,64],[21.4,63],[21.5,62],[21.3,61]]
};
const EUROPE_EXTRA=[[[12.5,38],[15.6,38.2],[15.1,36.7],[12.5,37.6]]]; // Sicily
function europeMap(selected,onToggle){
  const X=lon=>(lon+11)*11.2,Y=lat=>(71.5-lat)*14.2;
  const path1=pts=>'M'+pts.map(p=>X(p[0]).toFixed(1)+' '+Y(p[1]).toFixed(1)).join('L')+'Z';
  const path=pts=>Array.isArray(pts[0][0])?pts.map(path1).join(''):path1(pts);
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 640 560');svg.setAttribute('class','euromap');
  const mk=(d,cls)=>{const p=document.createElementNS(ns,'path');p.setAttribute('d',d);p.setAttribute('class',cls);svg.append(p);return p};
  EUROPE_LAND.forEach(l=>mk(path(l),'land'));
  EUROPE_EXTRA.forEach(l=>mk(path(l),'land'));
  const labs=[];
  const lab={RO:[25,45.9],DE:[10.3,51.3],IT:[12.3,43.1],FI:[26,63.5],SE:[15.3,62.3],PT:[-8.6,39.3],ES:[-3.5,40.3],DK:[9.2,56.3],LV:[24.6,56.95],PL:[19.5,52.2],HU:[19,47.2],FR:[2.3,46.7],GB:[-1.6,52.8],SK:[19.6,48.85]};
  Object.entries(EUROPE_COUNTRIES).forEach(([c,pts])=>{
    const p=mk(path(pts),'cty'+(selected.has(c)?' on':''));p.dataset.c=c;
    p.addEventListener('click',()=>{onToggle(c);p.classList.toggle('on',selected.has(c));svg.querySelectorAll('text[data-c="'+c+'"]').forEach(t=>t.classList.toggle('on',selected.has(c)))});
    const t=document.createElementNS(ns,'text');t.setAttribute('x',X(lab[c][0]));t.setAttribute('y',Y(lab[c][1]));t.setAttribute('text-anchor','middle');t.setAttribute('class','clab'+(selected.has(c)?' on':''));t.dataset.c=c;t.textContent=countryName(c);labs.push(t);
  });
  EUROPE_EXTRA.forEach(l=>mk(path(l),'cty sic'));
  labs.forEach(t=>svg.append(t));
  return svg;
}
/* ---------- first-start wizard ---------- */
function wizard(){
  if(document.getElementById('wiz'))return;
  const P=state.profile;
  let user=P.user||(()=>{const b=state.board&&state.board.path&&state.board.person;const u=WCC_USERS.find(x=>x.board===b);return u?u.code:''})();
  const sel=new Set(P.countries&&P.countries.length?P.countries:[]);
  const paths={tb:P.paths.tb,cs:P.paths.cs};
  const wrap=h('div',{id:'wiz'});document.body.append(wrap);
  const stepBox=h('div',{class:'wzcard'});wrap.append(stepBox);
  const dots=n=>h('div',{class:'wzdots'},[1,2,3,4].map(i=>h('i',{class:i===n?'on':''})));
  const stepIntro=()=>{
    stepBox.innerHTML='';wrap.classList.remove('map');
    stepBox.append(dots(1),h('h1','Welcome to WCC'),h('p',{class:'lead'},'First, one important thing: keep this app on your own computer.'),
      localExplainer(),
      h('div',{class:'wzbtns'},h('button',{class:'btn',onclick:step1},'I understand, continue')));
    trTree(stepBox);
  };
  const step1=()=>{
    stepBox.innerHTML='';
    stepBox.append(dots(2),h('h1','Welcome to the Wind Park Projects app'),h('p',{class:'lead'},'Which user are you?'),
      h('div',{class:'wzusers'},WCC_USERS.map(u=>h('button',{class:'wzuser'+(user===u.code?' on':''),onclick:()=>{user=u.code;step1()}},h('b',u.code),h('span',u.name)))),
      h('div',{class:'wzbtns'},h('label',{class:'btn soft sm wzimp',title:'Choose the projects.json file of your old app. Your projects and Planning hours come along.'},'I used the old app: import my data',h('input',{type:'file',accept:'.json',style:'display:none',onchange:importBackup})),h('span',{class:'sp'}),h('button',{class:'btn',disabled:!user,onclick:step2},'Next')));
    trTree(stepBox);
  };
  const step2=()=>{
    stepBox.innerHTML='';wrap.classList.add('map');
    const note=h('p',{class:'small'},'');
    const upd=()=>{note.textContent=sel.size?[...sel].map(countryName).join(', '):tr('Click one or more countries on the map')};
    const map=europeMap(sel,c=>{sel.has(c)?sel.delete(c):sel.add(c);upd();nx.disabled=!sel.size});
    const nx=h('button',{class:'btn',disabled:!sel.size,onclick:step3},'Next');
    stepBox.append(dots(3),h('h1','Which countries do you work on?'),h('p',{class:'lead'},'Choose one or more. You can change this later in Settings.'),
      h('div',{class:'wzmap'},map),note,h('div',{class:'wzbtns'},h('button',{class:'btn soft',onclick:()=>{wrap.classList.remove('map');step1()}},'Back'),nx));
    upd();trTree(stepBox);
  };
  const step3=()=>{
    stepBox.innerHTML='';
    const tb=h('input',{class:'tbin',value:paths.tb,spellcheck:'false'}),cs=h('input',{class:'tbin',value:paths.cs,spellcheck:'false'});
    stepBox.append(dots(4),h('h1','Shared files'),
      h('p',{class:'lead'},'The Teamboard and the Customer support are shared with the team on the H: drive. Your projects and your Planning stay on this computer.'),
      h('label',{class:'wzl'},'Teamboard data file'),tb,h('label',{class:'wzl'},'Customer support file'),cs,
      h('p',{class:'small'},'These are already filled in. If the H: drive is not available now, just continue: you can connect later in Settings.'),
      h('div',{class:'wzbtns'},h('button',{class:'btn soft',onclick:step2},'Back'),h('button',{class:'btn',onclick:()=>{
        const P=state.profile;const u=WCC_USERS.find(x=>x.code===user);
        P.user=user;P.paths={tb:tb.value.trim(),cs:cs.value.trim()};
        const order=[...sel].sort((a,b)=>(a==='RO'?-1:b==='RO'?1:0));
        order.forEach(addCountryTo);
        P.countries=P.countries.filter(c=>state.countries[c]);order.forEach(c=>{if(!P.countries.includes(c))P.countries.push(c)});
        P.current=order.includes(P.current)?P.current:order[0];
        state.board.person=u.board;state.board.path=P.paths.tb;
        P.done=true;bindCountry();try{migrate()}catch(e){}
        save();wrap.remove();render();setTimeout(()=>walkthrough&&walkthrough(),400);
      }},'Start')));
    trTree(stepBox);
  };
  stepIntro();
}
