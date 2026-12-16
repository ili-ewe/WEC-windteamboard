/* ============ Handovers (Apps tab) ============ */
APPS.push({id:'handover',name:'Handovers',icon:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"/><path d="m21 3 1 11h-2"/><path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3"/><path d="M3 4h8"/></svg>',run:()=>handoverModal()});
const hoToday=()=>new Date().toISOString().slice(0,10);
function hoRow(e){
  const on=h('input',{type:'checkbox',checked:!!(e.ho&&e.ho.on),onchange:ev=>{e.ho=e.ho||{};e.ho.on=ev.target.checked;detail.style.display=e.ho.on?'':'none';save()}});
  const due=h('input',{type:'date',class:'tbsel',value:(e.ho&&e.ho.due)||'',title:'Due date for the person taking over',onchange:ev=>{e.ho=e.ho||{};e.ho.due=ev.target.value;save()}});
  const note=h('input',{class:'tbin',placeholder:'Note for the person taking over',value:(e.ho&&e.ho.note)||'',oninput:ev=>{e.ho=e.ho||{};e.ho.note=ev.target.value;save()}});
  const detail=h('span',{class:'hodet',style:(e.ho&&e.ho.on)?'':'display:none'},due,note);
  return h('div',{class:'horow'},h('label',{class:'chk'},on,h('span','Hand-over task')),detail);
}
function hoTasksOf(pid){return state.planning.entries.filter(e=>e.ho&&e.ho.on&&e.project===pid)}
function handoverModal(){
  let tab='send';
  const body=h('div',{class:'hobody'});
  const m=modal('Handovers',body,null);m.classList.add('wide');
  const tabs=h('div',{class:'row'});
  const draw=()=>{
    tabs.innerHTML='';[['send','Prepare a handover'],['recv','Receive a handover']].forEach(([k,l])=>tabs.append(h('button',{class:'btn sm'+(tab===k?'':' soft'),onclick:()=>{tab=k;draw()}},l)));
    body.innerHTML='';body.append(tabs);
    (tab==='send'?hoSend:hoRecv)(body,draw);trTree(body);
  };
  draw();
}
let hoSel=null;
function hoSend(b,redraw){
  const P=state.profile;
  hoSel=hoSel||{countries:new Set(P.current?[P.current]:[]),projects:new Set()};
  b.append(h('p',{class:'small'},'Only the hand-over tasks you mark in Planning travel in the file. Hours, dates and the rest of your Planning stay private on your computer.'),
    h('h3','1. Countries'),h('div',{class:'row'},(P.countries||[]).map(c=>h('label',{class:'chk'},h('input',{type:'checkbox',checked:hoSel.countries.has(c),onchange:e=>{e.target.checked?hoSel.countries.add(c):hoSel.countries.delete(c);redraw()}}),h('span',nameOfCountry(c))))));
  [...hoSel.countries].forEach(c=>{
    const co=state.countries[c];if(!co)return;
    b.append(h('h3','2. Projects · '+nameOfCountry(c)));
    if(!co.projects.length){b.append(h('div',{class:'empty small'},'No projects in this country yet.'));return}
    co.projects.forEach(p=>{
      const tasks=hoTasksOf(p.id);
      const box=h('div',{class:'hoproj'});
      box.append(h('label',{class:'chk'},h('input',{type:'checkbox',checked:hoSel.projects.has(p.id),onchange:e=>{e.target.checked?hoSel.projects.add(p.id):hoSel.projects.delete(p.id);redraw()}}),h('b',p.name),
        h('span',{class:'chip'+(tasks.length?' ok':' warn')},tasks.length+' '+tr('hand-over tasks'))));
      if(hoSel.projects.has(p.id)){
        tasks.forEach(e=>{
          const t=h('input',{class:'tbin',value:e.text||'',oninput:ev=>{e.text=ev.target.value;save()}});
          const d=h('input',{type:'date',class:'tbsel',value:(e.ho&&e.ho.due)||'',onchange:ev=>{e.ho.due=ev.target.value;save()}});
          const n=h('input',{class:'tbin',placeholder:'Note',value:(e.ho&&e.ho.note)||'',oninput:ev=>{e.ho.note=ev.target.value;save()}});
          box.append(h('div',{class:'hotask'},t,d,n,h('button',{class:'ico',title:'Do not hand this over',onclick:()=>{e.ho.on=false;save();redraw()}},'✕')));
        });
        const nt=h('input',{class:'tbin',placeholder:'Add a hand-over task for '+p.name+'…'});
        const add=()=>{const v=nt.value.trim();if(!v)return;state.planning.entries.push({id:uid(),date:hoToday(),hours:0,text:v,project:p.id,ho:{on:true,due:'',note:''}});save();redraw()};
        nt.addEventListener('keydown',e=>{if(e.key==='Enter')add()});
        box.append(h('div',{class:'hotask'},nt,h('button',{class:'btn soft sm',onclick:add},'+ Add')));
      }
      b.append(box);
    });
  });
  const go=h('button',{class:'btn',onclick:()=>{
    let n=0;
    [...hoSel.countries].forEach(c=>{
      const co=state.countries[c];const ps=co.projects.filter(p=>hoSel.projects.has(p.id)&&hoTasksOf(p.id).length);
      if(!ps.length)return;
      const doc={format:'wcc-handover',v:1,code:c,country:nameOfCountry(c),from:state.profile.user,fromName:(userObj()||{}).name||'',date:hoToday(),
        projects:ps.map(p=>({id:p.id,name:p.name,tasks:hoTasksOf(p.id).map(e=>({id:e.id,text:e.text||'',due:(e.ho&&e.ho.due)||'',note:(e.ho&&e.ho.note)||''}))}))};
      downloadJSON(doc,'handover-'+c+'-'+(state.profile.user||'user')+'-'+hoToday()+'.json');n++;
    });
    toast(n?n+' '+tr('handover file(s) saved to Downloads, one per country'):tr('Nothing to hand over yet: tick projects that have hand-over tasks.'));
  }},'Create handover files');
  b.append(h('div',{class:'row',style:'margin-top:14px'},go));
}
function hoRecv(b,redraw){
  const inp=h('input',{type:'file',accept:'.json',style:'display:none',onchange:e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
    f.text().then(t=>{let o;try{o=JSON.parse(t)}catch(_){toast('That file could not be read');return}
      if(!o||o.format!=='wcc-handover'||!Array.isArray(o.projects)){toast('That is not a handover file');return}hoPreview(o,redraw)})}});
  b.append(h('p',{class:'small'},'Open a handover file you received. Adopt puts the tasks into your own Planning. Mirror keeps them as a list you can tick off, and a newer file from the same person replaces it.'),
    h('label',{class:'btn'},'Open handover file…',inp));
  b.append(h('h3','Received handovers'));
  let any=false;
  Object.keys(state.countries).forEach(c=>{
    const list=state.countries[c].handovers||[];if(!list.length)return;any=true;
    const byP={};list.forEach(x=>(byP[x.pname]=byP[x.pname]||[]).push(x));
    b.append(h('h4',nameOfCountry(c)));
    Object.entries(byP).forEach(([pn,ts])=>{
      b.append(h('div',{class:'hoproj'},h('b',pn),...ts.map(x=>h('label',{class:'chk hotask2'},h('input',{type:'checkbox',checked:!!x.done,onchange:e=>{x.done=e.target.checked;save()}}),
        h('span',x.text+(x.due?'  · '+tr('due')+' '+x.due:'')+(x.note?'  · '+x.note:'')),h('small',' ('+x.from+', '+x.date+')'))),
        h('button',{class:'btn soft sm',onclick:()=>{state.countries[c].handovers=state.countries[c].handovers.filter(y=>!(y.pname===pn));save();redraw()}},'Clear this list')));
    });
  });
  if(!any)b.append(h('div',{class:'empty small'},'Nothing received yet.'));
}
function hoPreview(o,redraw){
  const code=String(o.code||'').toUpperCase();
  const lines=o.projects.map(p=>h('div',{class:'hoproj'},h('b',p.name),...p.tasks.map(t=>h('div',{class:'small'},'• '+t.text+(t.due?' ('+t.due+')':'')+(t.note?' – '+t.note:'')))));
  const run=mode=>{
    addCountryTo(code);if(o.country&&!(state.profile.names||{})[code]&&!COUNTRY_LIST.some(x=>x[0]===code)){COUNTRY_LIST.push([code,o.country]);state.profile.names=Object.assign(state.profile.names||{},{[code]:o.country})}
    const co=state.countries[code];let n=0;
    o.projects.forEach(p=>{
      let lp=co.projects.find(x=>x.id===p.id)||co.projects.find(x=>tbNorm(x.name)===tbNorm(p.name));
      const pid=lp?lp.id:p.id;
      if(mode==='mirror'){co.handovers=(co.handovers||[]).filter(x=>!(x.from===o.from&&x.pid===pid))}
      p.tasks.forEach(t=>{
        if(mode==='mirror'){co.handovers.push({id:uid(),pid,pname:p.name,from:o.from||'?',date:o.date,text:t.text,due:t.due,note:t.note,done:false});n++}
        else if(lp){state.planning.entries.push({id:uid(),date:hoToday(),hours:0,text:t.text+(t.note?' ('+t.note+')':''),project:pid,ho:{on:false,due:t.due,note:t.note,adopted:o.from}});n++}
      });
    });
    if(mode==='adopt'&&!n)toast('No matching projects in '+nameOfCountry(code)+'. Use Mirror, or add the project first.');
    else toast(n+' '+tr('tasks')+' · '+(mode==='adopt'?tr('added to your Planning'):tr('mirrored')));
    save();redraw();
  };
  const m=modal('Handover from '+(o.from||'?')+' · '+(o.country||code)+' · '+(o.date||''),[...lines,h('p',{class:'small'},'Adopt: tasks go into your own Planning (for projects that exist in your app). Mirror: tasks are kept as a read-only list.')],
    [h('button',{class:'btn',onclick:()=>{closeModal();run('adopt')}},'Adopt'),h('button',{class:'btn soft',onclick:()=>{closeModal();run('mirror')}},'Mirror'),h('button',{class:'btn soft',onclick:closeModal},'Cancel')]);
  m.classList.add('wide');
  trTree(m);
}
