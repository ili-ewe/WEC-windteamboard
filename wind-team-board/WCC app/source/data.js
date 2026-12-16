/* ============ data ============ */
const KEY='ewe_wind_projects_v1';
const SEED=__SEED__;
const SERVER=location.protocol.startsWith('http');
const bc=window.BroadcastChannel?new BroadcastChannel('wpp'):null;
const uid=()=>Math.random().toString(36).slice(2,10);
const TB_DEFAULT='H:\\EWE SLR NAS\\Wind studies\\04 Other\\Tools\\wind-team-board\\team-board-data.json';
const CS_DEFAULT='H:\\EWE SLR NAS\\Wind studies\\04 Other\\Tools\\wind-team-board\\WCC app\\customer-service\\customer-service.json';
const CS_OLD='H:\\EWE SLR NAS\\Wind studies\\04 Other\\Tools\\wind-team-board\\customer-service\\customer-service.json';
const WCC_USERS=[{code:'BAGE',name:'Georgia Balan',board:'Georgia Balan'},{code:'EAP',name:'Elena Florentina Ilie',board:'Elena Ilie'},{code:'DIO',name:'Dragos Iordache',board:'Dragos Iordache'},{code:'ACO',name:'Alexandra Constantinescu',board:'Alexandra Constantinescu'},{code:'ILI',name:'Ionut Lita',board:'Ionut Lita'},{code:'RAM',name:'Razvan Mihailescu',board:'Razvan Mihailescu'},{code:'LEKA',name:'Lea Kastner',board:'Lea Kastner'}];
const COUNTRY_LIST=[['RO','Romania'],['DE','Germany'],['FI','Finland'],['IT','Italy'],['SE','Sweden'],['PT','Portugal'],['LV','Latvia'],['PL','Poland'],['DK','Denmark'],['ES','Spain'],['HU','Hungary'],['FR','France'],['GB','England'],['SK','Slovakia']];
const countryName=c=>(COUNTRY_LIST.find(x=>x[0]===c)||[c,c])[1];
let state,adopted=null;
function freshState(){
  return {v:5,profile:{done:false,user:'',countries:[],current:'',label:'code',paths:{tb:TB_DEFAULT,cs:CS_DEFAULT},appearance:{},tourDone:false,autoSubmit:false,lang:'',theme:''},
    countries:{},projects:[],scalers:[],handovers:[],planning:{entries:[]},board:{path:'',person:'Georgia Balan',map:{},names:{}}};
}
function bindCountry(){
  const p=state.profile,c=state.countries;
  if(!p.current||!c[p.current])p.current=(p.countries||[]).find(x=>c[x])||Object.keys(c)[0]||'';
  const cur=c[p.current]||{};
  state.projects=cur.projects=cur.projects||[];
  state.scalers=cur.scalers=cur.scalers||[];
  state.handovers=cur.handovers=cur.handovers||[];
}
function normalizeState(){
  const d=freshState();
  state.v=5;state.profile=Object.assign(d.profile,state.profile||{});
  state.profile.paths=Object.assign({tb:TB_DEFAULT,cs:CS_DEFAULT},state.profile.paths||{});
  if(state.profile.paths.cs===CS_OLD)state.profile.paths.cs=CS_DEFAULT;
  state.profile.appearance=state.profile.appearance||{};
  state.countries=state.countries||{};
  state.planning=state.planning||{entries:[]};
  state.board=Object.assign(d.board,state.board||{});
  state.board.map=state.board.map||{};state.board.names=state.board.names||{};
  if(!state.profile.countries.length)state.profile.countries=Object.keys(state.countries);
  bindCountry();
}
const packState=()=>JSON.stringify(state,function(k,v){return this===state&&(k==='projects'||k==='scalers'||k==='handovers')?undefined:v});
function load(){
  if(SERVER){
    state=SEED?JSON.parse(JSON.stringify(SEED)):freshState();
    // data written to this browser's storage by older versions is adopted once (only for an install that has no data yet)
    if(!SEED){let ls=null;try{ls=localStorage.getItem(KEY)}catch(e){}
      if(ls){try{const o=JSON.parse(ls);if(o&&o.projects){state.countries.RO={projects:o.projects,scalers:o.scalers||[],handovers:[]};state.planning=o.planning||state.planning;state.board=o.board||state.board;state.profile.countries=['RO'];state.profile.current='RO';adopted=ls}}catch(e){}}}
    normalizeState();return;
  }
  state=freshState();
  try{const s=localStorage.getItem(KEY);if(s){const o=JSON.parse(s);if(o&&o.countries)state=o}}catch(e){}
  normalizeState();
}
let saveT;
const pushState=()=>fetch('/api/save',{method:'POST',headers:{'X-App':'1'},body:packState()});
function save(){
  clearTimeout(saveT);
  saveT=setTimeout(()=>{
    if(SERVER){pushState().then(r=>{if(!r.ok)throw 0;if(bc)bc.postMessage(packState())}).catch(()=>toast('Could not save. Is the app still running?'))}
    else try{localStorage.setItem(KEY,packState())}catch(e){}
  },250);
}
function touch(p){p.updated=new Date().toISOString().slice(0,10);save()}
load();
migrate();
if(SERVER&&adopted){pushState().then(r=>{if(r.ok){try{localStorage.setItem(KEY+'_bak',adopted);localStorage.removeItem(KEY)}catch(e){}}}).catch(()=>{})}
