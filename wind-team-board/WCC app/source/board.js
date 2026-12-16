/* ============ Teamboard (shared team file, read and written by the launcher) ============ */
const TB_TASKS=['AEP','AEP (W2E/WGUARD/SC)','AEP+Turbulence','WIND DATA','SHADOW','SOUND','OPTIMIZE','PHOTOMONTAGE','LOSS&UNCERTAINTY','WIND CAMPAIGN','TR6','T-RIX','HOURLY','OTHER'];
const TB_WS=[['planned','To be started'],['progress','Working on it'],['blocked','Blocked'],['review','Final check'],['done','Done']];
const TB_PMS=['Anna Helene Menzel','Anna Heymann','Bonnie Baraniak','Christine Meyer','Fabian Lange','Gerda Böttger','Greta Johanna Dudde','Maximilian Gipp','Merle Risy','Michaela Birngruber','Sebastian Käding','Sophia Hubel','Sven Hebel','Theresa Hartmann'];
const TB_PEOPLE=['Dragos Iordache','Razvan Mihailescu','Alexandra Constantinescu','Elena Ilie','Ionut Lita','Georgiana Crina Radu','Georgia Balan','Lea Karstner'];
let tbInfo=null,tbErr='',tbBusy=false;
const tbApi=(u,b)=>fetch(u,{method:'POST',headers:{'X-App':'1'},body:JSON.stringify(b)}).then(r=>r.json());
const tbNorm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const tbLabel=p=>p.name+' · '+(p.country||'')+(p.person?' · '+p.person:'')+' · #'+p.id;
function tbPidOf(v){const m=String(v||'').match(/#([\w-]+)\s*$/);return m?m[1]:''}
function tbName(pid){const p=tbInfo&&tbInfo.projects.find(x=>x.id===pid);return p?tbLabel(p):(pid?'#'+pid:'')}
async function tbLoad(){
  tbErr='';tbInfo=null;
  if(!state.board.path){tbErr='Not connected yet';tbRefreshBar();return null}
  tbBusy=true;tbRefreshBar();
  try{const r=await tbApi('/api/tb/info',{path:state.board.path});
    if(r.ok){tbInfo=r;tbInfo.at=Date.now();setTimeout(tbRelink,0)}else tbErr=r.error||'Cannot read the file';
  }catch(e){tbErr='The app could not reach the launcher'}
  tbBusy=false;tbRefreshBar();tbPmList();return tbInfo;
}
function tbSuggest(park){
  if(!tbInfo)return '';
  const n=tbNorm(park.name),ro=tbInfo.projects.filter(p=>tbNorm(p.country)===tbNorm(nameOfCountry(state.profile.current)));
  let c=ro.filter(p=>tbNorm(p.name)===n);
  if(c.length>1){const mine=c.filter(p=>p.person===state.board.person);if(mine.length)c=mine}
  if(c.length===1)return c[0].id;
  return '';
}
function tbPidFor(parkId){
  if(String(parkId||'').startsWith('tb:'))return String(parkId).slice(3);
  const m=state.board.map[parkId];if(m)return m;
  const p=proj(parkId);return p?tbSuggest(p):'';
}
const tbSig=e=>JSON.stringify([e.date,e.hours,(e.text||'').trim(),e.project,tbTasksOf(e).join('|'),e.tbWs||'',e.tbPrio||'',e.tbDue||'',e.tbPm||'',e.tbStart||'',e.tbEnd||'',e.tbDate||'',(e.tbCom||'').trim()]);
function tbState(e){
  if(!(e.hours>0)||!e.project)return 'skip';
  if(!e.sent)return 'new';
  return e.sent.sig===tbSig(e)?'sent':'changed';
}
function tbChipText(e){
  const s=tbState(e);
  if(s==='skip')return !e.project?'Choose a project to submit':'Add hours to submit';
  if(s==='new')return 'Not submitted yet';
  if(s==='changed')return 'Changed since submit';
  const d=new Date(e.sent.at);
  return 'Submitted ✓ '+String(d.getDate()).padStart(2,'0')+'.'+String(d.getMonth()+1).padStart(2,'0')+' '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
}
function tbUpdChips(){
  document.querySelectorAll('.tbchip[data-eid]').forEach(c=>{
    const e=state.planning.entries.find(x=>x.id===c.dataset.eid);if(!e)return;
    c.textContent=tr(tbChipText(e));c.className='tbchip chip '+({sent:'ok',changed:'warn'}[tbState(e)]||'');
    c.dataset.eid=e.id;
  });
}
function tbTasksOf(e){return (Array.isArray(e.tbTasks)?e.tbTasks:(e.tbTask?[e.tbTask]:[])).filter(Boolean)}
function tbAllTasks(){return [...new Set([...TB_TASKS,...((state.profile&&state.profile.customTasks)||[])])]}
/* several task types per entry: chips with ✕, a list to add from, and "Other" to type a new one (remembered for next time) */
function tkPick(e,chg){
  const box=h('div',{class:'tkpick'});
  const set=a=>{e.tbTasks=a;delete e.tbTask;chg();draw()};
  const add=v=>{v=(v||'').trim();if(!v){draw();return}
    const known=tbAllTasks().find(x=>x.toLowerCase()===v.toLowerCase()),val=known||v;
    if(!known){const pr=state.profile;pr.customTasks=(pr.customTasks||[]).concat([val])}
    const cur=tbTasksOf(e);set(cur.includes(val)?cur:cur.concat([val]))};
  function other(){
    const inp=h('input',{class:'tbsel',placeholder:'New task type, then Enter',onkeydown:ev=>{if(ev.key==='Enter'){ev.preventDefault();add(inp.value)}else if(ev.key==='Escape')draw()},
      onblur:()=>setTimeout(()=>{if(inp.isConnected)add(inp.value)},120)});
    box.lastChild.replaceWith(inp);inp.focus();
  }
  function draw(){
    box.innerHTML='';
    const cur=tbTasksOf(e);
    cur.forEach(x=>box.append(h('span',{class:'tkchip'},x,h('b',{title:'Remove',onclick:()=>set(cur.filter(y=>y!==x))},'✕'))));
    box.append(h('select',{class:'tbsel',title:'Task types on the Teamboard (you can choose several)',onchange:ev=>{const v=ev.target.value;if(v==='__other'){other();return}if(v&&!cur.includes(v))set(cur.concat([v]))}},
      h('option',{value:''},cur.length?'+ Task type…':'Task type…'),
      tbAllTasks().filter(x=>!cur.includes(x)).map(x=>h('option',{value:x},x)),
      h('option',{value:'__other'},'✎ Other (type it)…')));
  }
  draw();return box;
}
function tbEntryRow(e){
  const chg=()=>{save();tbUpdChips()};
  const sel=(k,title,first,opts)=>{const s=h('select',{class:'tbsel',title,onchange:ev=>{e[k]=ev.target.value;chg()}},h('option',{value:''},first),opts.map(o=>Array.isArray(o)?h('option',{value:o[0]},o[1]):h('option',{value:o},o)));s.value=e[k]||'';return s};
  const dat=(k,title)=>h('input',{type:'date',class:'tbsel',title,value:e[k]||'',onchange:ev=>{e[k]=ev.target.value;chg()}});
  const fld=(l,el)=>h('label',{class:'tbf'},h('span',l),el);
  const chip=h('span',{class:'tbchip chip','data-eid':e.id},'');
  const pm=h('input',{class:'tbsel',list:'tbpms',value:e.tbPm||'',placeholder:'PM',title:'Project manager',onchange:ev=>{e.tbPm=ev.target.value.trim();chg()}});
  const com=h('textarea',{class:'tbcom',rows:1,placeholder:'Workflow comment for the Teamboard (optional)',oninput:ev=>{e.tbCom=ev.target.value;ev.target.style.height='auto';ev.target.style.height=ev.target.scrollHeight+'px';chg()}});
  com.value=e.tbCom||'';
  const r=h('div',{class:'tbrow'},h('span',{class:'tbl'},'Teamboard'),
    tkPick(e,chg),
    sel('tbWs','Status on the Teamboard','Status (leave as is)',TB_WS),chip,
    h('div',{class:'tbgrid'},
      fld('PM',pm),fld('Due date',dat('tbDue','Due date')),fld('Priority',sel('tbPrio','Priority','–',['Low','Medium','High'])),
      fld('Estimated period – Start',dat('tbStart','Estimated period – Start')),fld('Estimated period – End',dat('tbEnd','Estimated period – End')),fld('Date',dat('tbDate','Date'))),
    com);
  chip.textContent=tr(tbChipText(e));chip.className='tbchip chip '+({sent:'ok',changed:'warn'}[tbState(e)]||'');
  setTimeout(()=>{com.style.height='auto';com.style.height=com.scrollHeight+'px'},0);
  return r;
}
function tbPmList(){
  let dl=document.getElementById('tbpms');if(dl)dl.remove();
  const l=[...new Set([...TB_PMS,...(tbInfo?tbInfo.pms:[])])].sort((a,b)=>a.localeCompare(b));
  document.body.append(h('datalist',{id:'tbpms'},l.map(n=>h('option',{value:n}))));
}
let tbBar=null;
function tbRefreshBar(){
  if(!tbBar)return;
  const on=!!tbInfo;
  tbBar.className='tbstat chip'+(on?' ok':(tbBusy?'':' warn'));
  tbBar.textContent=tr(tbBusy?'Connecting to Teamboard…':on?'Teamboard connected':(state.board.path?'Teamboard: '+tbErr:'Teamboard not connected'));
}
function tbHeadBits(){
  tbPmList();
  tbBar=h('button',{class:'tbstat chip',title:'Teamboard connection',onclick:tbSettings},'');
  tbRefreshBar();
  if(!tbInfo&&!tbBusy&&state.board.path&&!tbErr)tbLoad();
  return [tbBar,
    h('button',{class:'btn sm',onclick:tbSubmitModal},'⬆ Submit to Teamboard')];
}
function tbDatalist(){
  let dl=document.getElementById('tbdl');if(dl)dl.remove();
  dl=h('datalist',{id:'tbdl'},(tbInfo?tbInfo.projects:[]).map(p=>h('option',{value:tbLabel(p)})));
  document.body.append(dl);
}
function tbSettings(){
  const b=state.board;
  const path=h('input',{class:'tbin',value:b.path||'',placeholder:'C:\\…\\team-board-data.json',spellcheck:'false'});
  const stat=h('div',{class:'tbmsg'});
  const person=h('select',{class:'tbsel'},TB_PEOPLE.map(n=>h('option',{value:n},n)));person.value=b.person;
  const maps=h('div',{class:'tbmaps'});
  const drawMaps=()=>{maps.innerHTML='';tbDatalist();
    maps.append(h('div',{class:'tbmh'},'Which Teamboard project is each wind park?'));
    state.projects.forEach(p=>{
      const cur=b.map[p.id]||'',sug=cur?'':tbSuggest(p);
      const inp=h('input',{class:'tbin',list:'tbdl',value:tbName(cur||sug)||'',placeholder:tbInfo?'Type to search the Teamboard list…':'Connect first',disabled:!tbInfo,
        onchange:ev=>{const id=tbPidOf(ev.target.value);if(id)b.map[p.id]=id;else if(!ev.target.value.trim())delete b.map[p.id];save();drawMaps()}});
      maps.append(h('div',{class:'tbmr'},h('b',p.name),inp,!cur&&sug&&h('span',{class:'chip'},'Suggested'),cur&&h('span',{class:'chip ok'},'Saved')));
    });
  };
  const test=async()=>{
    b.path=path.value.trim().replace(/^"|"$/g,'');b.person=person.value;save();
    stat.textContent=tr('Connecting…');stat.className='tbmsg';
    await tbLoad();
    if(tbInfo){stat.textContent=tr('Connected')+' · '+tbInfo.projects.length+' '+tr('projects')+' · '+tr('file last saved')+' '+new Date(tbInfo.mtime*1000).toLocaleString();stat.className='tbmsg ok'}
    else{stat.textContent=tbErr;stat.className='tbmsg bad'}
    drawMaps();
  };
  const body=h('div',{class:'tbset'},
    h('p',{class:'small'},'Paste the path of the shared Teamboard data file (the .json, not the .html). In Explorer: Shift + right-click the file › Copy as path. The app reads and writes it directly, so there is nothing to reconnect each time.'),
    h('label','Teamboard data file'),path,
    h('label','Submit as'),person,
    h('div',{class:'tbactions'},h('button',{class:'btn',onclick:test},'Connect / test'),stat),maps);
  const m=modal('Teamboard connection',body,[h('button',{class:'btn',onclick:closeModal},'Done')]);m.classList.add('wide');
  if(b.path&&!tbInfo)test();else drawMaps();
  if(tbInfo&&b.path){stat.textContent=tr('Connected')+' · '+tbInfo.projects.length+' '+tr('projects');stat.className='tbmsg ok'}
}
async function tbSubmitModal(){
  const b=state.board;
  if(!b.path){tbSettings();return}
  const body=h('div',{class:'tbsub'},h('div',{class:'empty'},'Connecting…'));
  const foot=h('div',{style:'display:contents'});
  const m=modal('Submit to Teamboard',body,foot);m.classList.add('wide');
  await tbLoad();
  body.innerHTML='';foot.innerHTML='';
  if(!tbInfo){body.append(h('div',{class:'tbmsg bad'},tbErr||'Cannot read the Teamboard file'),
    h('button',{class:'btn',onclick:()=>{closeModal();tbSettings()}},'Open connection settings'));return}
  tbDatalist();
  const all=state.planning.entries.filter(e=>e.hours>0&&e.project);
  const todo=all.filter(e=>tbState(e)!=='sent').sort((x,y)=>y.date.localeCompare(x.date));
  const noProj=state.planning.entries.filter(e=>e.hours>0&&!e.project).length;
  if(!todo.length){body.append(h('div',{class:'empty'},tr('Everything is already on the Teamboard.')+(noProj?' '+noProj+' '+tr('entries have no project selected.'):'')));
    foot.append(h('button',{class:'btn',onclick:closeModal},'Close'));return}
  const rows=[];
  body.append(h('p',{class:'small'},h('span','Submitting as'),' ',h('b',b.person),'. ',h('span','Entries you already submitted are not repeated. If you change one later it is updated, not duplicated.')));
  const table=h('div',{class:'tbtab'});
  todo.forEach(e=>{
    const sel={on:true,pid:tbPidFor(e.project)};
    const cb=h('input',{type:'checkbox',checked:true,onchange:()=>{sel.on=cb.checked;upd()}});
    const inp=h('input',{class:'tbin',list:'tbdl',value:tbName(sel.pid),placeholder:'Choose the Teamboard project…',
      onchange:ev=>{sel.pid=tbPidOf(ev.target.value);upd()}});
    const d=e.date.split('-');
    const extra=[tbTasksOf(e).join(' + '),e.tbWs&&TB_WS.find(x=>x[0]===e.tbWs)[1],e.tbPrio,e.tbDue&&('due '+e.tbDue),e.tbPm,e.tbStart&&('start '+e.tbStart),e.tbEnd&&('end '+e.tbEnd),e.tbDate&&('date '+e.tbDate),(e.tbCom||'').trim()&&'+ comment'].filter(Boolean).join(' · ');
    table.append(h('div',{class:'tbline'},cb,h('span',{class:'tbd'},d[2]+'.'+d[1]),h('b',{class:'tbp'},planPName(e.project)),inp,
      h('span',{class:'tbh'},fmtH(e.hours)),h('span',{class:'tbn'},(e.text||'').trim()||'—',extra&&h('small',extra)),
      e.sent&&h('span',{class:'chip warn'},'Update')));
    rows.push({e,sel});
  });
  body.append(table);
  const go=h('button',{class:'btn',onclick:async()=>{
    const pick=rows.filter(r=>r.sel.on);
    if(pick.some(r=>!r.sel.pid)){toast('Choose a Teamboard project for each ticked entry');return}
    go.disabled=true;go.textContent=tr('Submitting…');
    const byPid={};
    pick.forEach(({e,sel})=>{const it=byPid[sel.pid]=byPid[sel.pid]||{pid:sel.pid,hours:[],meta:{}};
      it.hours.push({id:'pl_'+e.id,date:e.date,h:e.hours,note:(e.text||'').trim()});
      tbTasksOf(e).forEach(x=>(it.meta.tasks=it.meta.tasks||[]).push(x));
      if(e.tbWs)it.meta.ws=e.tbWs;
      [['tbDue','due'],['tbPrio','prio'],['tbPm','pm'],['tbStart','start'],['tbEnd','end'],['tbDate','date']].forEach(([a,k])=>{if(e[a])it.meta[k]=e[a]});
      if((e.tbCom||'').trim())it.comment={id:'plc_'+e.id,text:e.tbCom.trim()};
      if(e.project&&!String(e.project).startsWith('tb:')&&!state.board.map[e.project]&&sel.pid)state.board.map[e.project]=sel.pid;
    });
    try{
      const r=await tbApi('/api/tb/submit',{path:b.path,person:b.person,items:Object.values(byPid)});
      if(!r.ok)throw new Error(r.error);
      const at=new Date().toISOString();
      pick.forEach(({e,sel})=>{e.sent={sig:tbSig(e),pid:sel.pid,at}});
      save();closeModal();render();
      toast(tr('Submitted')+' · '+(r.hours||0)+' '+tr('hour entries')+(r.meta?' · '+r.meta+' '+tr('project updates'):'')+(r.comments?' · '+r.comments+' '+tr('comments'):'')+((r.skipped||[]).length?' · '+r.skipped.length+' '+tr('skipped (deleted on the board)'):''));
    }catch(err){go.disabled=false;go.textContent=tr('Submit');body.prepend(h('div',{class:'tbmsg bad'},String(err.message||err)))}
  }},'Submit');
  const upd=()=>{const n=rows.filter(r=>r.sel.on).length;go.textContent=tr('Submit')+' '+n;go.disabled=!n};upd();
  foot.append(h('button',{class:'btn soft',onclick:()=>{closeModal();tbSettings()}},'⚙ Connection'),go);
}
