/* ============ Teamboard tab, pending queue, relinking, new projects ============ */
let tbRO=false,tbFrame=null;
function tbView(){
  const wrap=h('div',{class:'tbtabw'});
  const P=state.profile;
  if(!P.paths.tb){wrap.append(pageHead('Teamboard','',  'teamboard'),h('div',{class:'empty'},'No Teamboard file is set. Open Settings › Shared files.'));return wrap}
  const url=()=>'/teamboard?path='+encodeURIComponent(P.paths.tb)+'&ro='+(tbRO?1:0)+'&dark='+(theme==='dark'?1:0)+'&t='+Date.now();
  const fr=h('iframe',{class:'tbframe',src:url()});tbFrame=fr;
  const ro=h('label',{class:'chk rotg'},h('input',{type:'checkbox',checked:tbRO,onchange:e=>{tbRO=e.target.checked;fr.src=url();rod.textContent=tbRO?tr('Meeting mode: read-only'):tr('Editing is on')}}),h('span','Meeting mode (read-only)'));
  const rod=h('span',{class:'chip'+(tbRO?' warn':' ok')},tr(tbRO?'Meeting mode: read-only':'Editing is on'));
  wrap.append(pageHead('Teamboard','The shared team board. It reads and writes the shared file directly.','teamboard',[ro,rod,
    h('button',{class:'btn soft sm',title:'Reload from the shared file (no cost)',onclick:()=>{fr.src=url()}},'↻ Refresh'),
    h('button',{class:'btn sm',onclick:tbNewProjectModal},'+ New Teamboard project')]),fr);
  return wrap;
}
/* ----- pending hours ----- */
function tbPendingList(){
  if(!state.board.path&&!state.profile.paths.tb)return [];
  return state.planning.entries.filter(e=>e.hours>0&&e.project&&tbState(e)!=='sent');
}
function tbPending(){return tbPendingList().length}
let tbAutoBusy=false;
async function tbAutoSubmit(){
  if(tbAutoBusy||!state.profile.autoSubmit||!state.board.path)return;
  const todo=tbPendingList().filter(e=>tbPidFor(e.project));
  if(!todo.length)return;
  tbAutoBusy=true;
  try{
    if(!tbInfo)await tbLoad();
    if(!tbInfo)return;
    const byPid={};
    todo.forEach(e=>{const pid=tbPidFor(e.project);
      const it=byPid[pid]=byPid[pid]||{pid,hours:[],meta:{}};
      it.hours.push({id:'pl_'+e.id,date:e.date,h:e.hours,note:(e.text||'').trim()});
      tbTasksOf(e).forEach(x=>(it.meta.tasks=it.meta.tasks||[]).push(x));
      if(e.tbWs)it.meta.ws=e.tbWs;
      [['tbDue','due'],['tbPrio','prio'],['tbPm','pm'],['tbStart','start'],['tbEnd','end'],['tbDate','date']].forEach(([a,k])=>{if(e[a])it.meta[k]=e[a]});
      if((e.tbCom||'').trim())it.comment={id:'plc_'+e.id,text:e.tbCom.trim()};
    });
    const r=await tbApi('/api/tb/submit',{path:state.board.path,person:state.board.person,items:Object.values(byPid)});
    if(r.ok){const at=new Date().toISOString();todo.forEach(e=>{e.sent={sig:tbSig(e),pid:tbPidFor(e.project),at}});save();if(!document.getElementById('ov')&&!(document.activeElement&&/INPUT|TEXTAREA/.test(document.activeElement.tagName)))render();toast(tr('Sent to the Teamboard automatically')+' · '+todo.length)}
  }catch(e){}finally{tbAutoBusy=false}
}
setInterval(()=>{if(SERVER&&state.profile.done&&!poppedV&&!popped&&!poppedApp)tbAutoSubmit()},60000);
/* ----- name-based relinking after SharePoint ids change ----- */
function tbRelink(){
  if(!tbInfo)return;
  const have=new Set(tbInfo.projects.map(p=>p.id));let n=0;
  Object.values(state.countries).forEach((c,ci)=>{
    const cc=Object.keys(state.countries)[ci];
    (c.projects||[]).forEach(p=>{
      const m=state.board.map[p.id];
      if(!m||have.has(m))return;
      const cand=tbInfo.projects.filter(x=>tbNorm(x.name)===tbNorm(p.name)&&(!x.country||tbNorm(x.country)===tbNorm(nameOfCountry(cc))));
      if(cand.length===1){state.board.map[p.id]=cand[0].id;
        state.planning.entries.forEach(e=>{if(e.sent&&e.sent.pid===m)e.sent.pid=cand[0].id});n++}
    });
  });
  const nm=state.board.names||{};
  state.planning.entries.forEach(e=>{if(!planIsTb(e.project))return;const id=e.project.slice(3);if(have.has(id)||!nm[id])return;
    const c=tbInfo.projects.filter(x=>tbNorm(x.name)===tbNorm(nm[id]));
    if(c.length===1){const nid=c[0].id;e.project='tb:'+nid;nm[nid]=c[0].name;if(e.sent){if(e.sent.pid===id)e.sent.pid=nid;e.sent.sig=tbSig(e)}n++}});
  if(n){save();toast(n+' '+tr('Teamboard link(s) updated by project name'))}
}
function tbNewProjectModal(){
  const name=h('input',{class:'tbin',placeholder:'Project name'});
  const ctry=h('input',{class:'tbin',value:nameOfCountry(state.profile.current)});
  const msg=h('div',{class:'tbmsg'});
  modal('New Teamboard project',[h('p',{class:'small'},'Adds a project that exists only on the Teamboard (it gets an id starting with new-). If a project with this name is already there, it is reused, never duplicated.'),
    h('label','Name'),name,h('label','Country'),ctry,msg],
    [h('button',{class:'btn',onclick:async()=>{
      if(!name.value.trim()){msg.textContent=tr('Give the project a name.');return}
      const r=await tbApi('/api/tb/newproject',{path:state.board.path,name:name.value.trim(),country:ctry.value.trim(),person:state.board.person});
      if(!r.ok){msg.textContent=r.error;msg.className='tbmsg bad';return}
      closeModal();toast((r.exists?tr('Already on the Teamboard: '):tr('Created on the Teamboard: '))+r.name);
      tbInfo=null;await tbLoad();if(tbFrame)tbFrame.src=tbFrame.src;render();
    }},'Create')],true);
}
/* ----- adding a project to the app ----- */
function emptyTablesFrom(base){
  return JSON.parse(JSON.stringify(base)).map(t=>({...t,id:uid(),rows:t.rows.map((r,ri)=>r.map((c,ci)=>({...c,v:(t.header&&ri===0)||(t.labelCol&&ci===0)?c.v:''})))}));
}
function newProject(){
  const cur=state.profile.current;
  let mode=tbInfo?'tb':'new';
  const body=h('div');
  const nameIn=h('input',{class:'tbin',placeholder:'e.g. Baneasa'});
  const pick=h('input',{class:'tbin',list:'tbdl',placeholder:'Type to search the Teamboard list…'});
  const tmpl=h('select',{class:'tbsel'},h('option',{value:''},'Standard sections and tables (empty)'),
    state.projects.map(p=>h('option',{value:p.id},'Same structure as '+p.name)));
  const alsoTb=h('input',{type:'checkbox'});
  const draw=()=>{
    body.innerHTML='';
    body.append(h('div',{class:'row'},
      h('button',{class:'btn sm'+(mode==='tb'?'':' soft'),onclick:async()=>{mode='tb';if(!tbInfo&&state.board.path)await tbLoad();tbDatalist();draw()}},'From the Teamboard list'),
      h('button',{class:'btn sm'+(mode==='new'?'':' soft'),onclick:()=>{mode='new';draw()}},'From scratch')));
    if(mode==='tb'){
      body.append(h('p',{class:'small'},tbInfo?'Choose a project that is already on the Teamboard. It is linked automatically, so your hours land on the right project.':'The Teamboard is not connected, so its list is not available. Use “From scratch”.'),pick);
      tbDatalist();
    }else body.append(h('label','Name of the wind park'),nameIn,h('label','Tables'),tmpl,
      state.board.path&&h('label',{class:'chk'},alsoTb,h('span','Also create it on the Teamboard')));
    trTree(body);
  };
  const go=async()=>{
    let name,pid='';
    if(mode==='tb'){pid=tbPidOf(pick.value);const t=tbInfo&&tbInfo.projects.find(x=>x.id===pid);if(!t){toast('Choose a project from the list');return}name=t.name}
    else{name=nameIn.value.trim();if(!name)return}
    if(state.projects.some(p=>tbNorm(p.name)===tbNorm(name))){toast('A project with this name already exists in '+nameOfCountry(cur));return}
    const base=state.projects.find(p=>p.id===tmpl.value)||state.projects[0];
    const tables=emptyTablesFrom(base&&mode==='new'&&tmpl.value?base.tables:(base?base.tables:TPL_TABLES));
    const p={id:uid(),name,folder:'',updated:new Date().toISOString().slice(0,10),tables,coords:{cols:['User label','Y (east)','X (north)','Z [m]'],rows:[]},sec:'status'};
    if(base&&base.secs&&tmpl.value)p.secs=JSON.parse(JSON.stringify(base.secs));
    p.tables.forEach(t=>{if(!t.sec)t.sec='status'});
    if(mode==='new'&&alsoTb.checked){
      const r=await tbApi('/api/tb/newproject',{path:state.board.path,name,country:nameOfCountry(cur),person:state.board.person});
      if(r.ok)pid=r.id;else toast(r.error||'Could not create it on the Teamboard');
    }
    state.projects.push(p);if(pid)state.board.map[p.id]=pid;
    try{migrate()}catch(e){}
    save();closeModal();openProject(p.id);
  };
  modal('New project',body,[h('button',{class:'btn',onclick:go},'Create project')],true);
  draw();
}
