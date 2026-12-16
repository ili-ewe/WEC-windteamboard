/* ============ home ============ */
function homeView(){
  const wrap=h('div');
  let q='';
  const now=new Date();
  const grid=h('div',{class:'grid'}),sum=h('div',{class:'upsum'});
  const drawSum=()=>{const n=state.projects.length,ok=state.projects.filter(p=>p.upd).length;
    sum.innerHTML=turbSVG(n&&ok===n?'green':'orange')+'<span>'+ok+' of '+n+' projects up to date</span>'};
  const draw=()=>{
    grid.innerHTML='';
    const list=state.projects.filter(p=>p.name.toLowerCase().includes(q.toLowerCase()));
    list.forEach(p=>{
      const resp=lookup(p,'Responsabil'),lay=lookup(p,'# turbine layout curent'),nxt=lookup(p,'Avize: next').split('\n')[0];
      const cover=h('div',{class:'cover'});
      if(p.photo)cover.style.backgroundImage='url("'+p.photo+'")';else cover.innerHTML=turbSVG('ghost');
      const scTxt=scalerChipText(p),mcTxt=mcpChipText(p);
      grid.append(h('div',{class:'pcard','data-pid':p.id,onclick:()=>openProject(p.id)},
        cover,turbBtn(p,draw),
        h('div',{class:'pbody'},
          h('h3',p.name),
          lay&&h('div',{class:'sub'},lay.split('\n')[0]),
          h('div',{class:'chips'},
            resp&&h('span',{class:'chip'},'👤 '+resp),
            h('span',{class:'chip next'+(nxt?'':' dim')},'Next: '+(nxt||'–')),
            scTxt&&h('span',{class:'chip scl'},scTxt),
            mcTxt&&h('span',{class:'chip scl'},mcTxt),
            h('span',{class:'chip'+(p.coords&&p.coords.rows.length?' ok':'')},(p.coords?p.coords.rows.length:0)+' turbines'),
            !p.folder&&h('span',{class:'chip'},'No folder yet'),
            h('span',{class:'chip'},'Updated '+(p.updated||'-')))),
        h('button',{class:'ico del',title:'Delete project',onclick:e=>{e.stopPropagation();if(confirm('Delete project "'+p.name+'" and all its tables?')){state.projects=state.projects.filter(x=>x!==p);openTabs=openTabs.filter(x=>x!==p.id);save();render()}}},'🗑')));
    });
    if(!q)grid.append(h('div',{class:'pcard new',onclick:newProject},h('div',{class:'plus'},'+'),'New project'));
    if(q&&!list.length)grid.append(h('div',{class:'empty'},'No project matches "'+q+'".'));
    drawSum();
  };
  wrap.append(
    h('div',{class:'hhead'},
      h('div',h('h1','Your wind parks'),h('p',{class:'lead'},'Pick a project to see its summary.')),
      h('div',{class:'today'},h('b',WDAYS[(now.getDay()+6)%7]),h('span',now.getDate()+' '+MONTHS[now.getMonth()]+' '+now.getFullYear()))),
    h('div',{class:'tools'},
      h('input',{class:'search',placeholder:'Search projects…',oninput:e=>{q=e.target.value;draw()}}),
      h('button',{class:'btn soft sm',onclick:exportBackup},'Save backup (.json)'),
      h('label',{class:'btn soft sm'},'Restore backup',h('input',{type:'file',accept:'.json',style:'display:none',onchange:importBackup})),
      sum),
    grid);
  draw();
  return wrap;
}
function newProject(){
  const inp=h('input',{class:'search',placeholder:'e.g. RO-Baneasa',style:'width:100%;max-width:none'});
  const go=()=>{
    const name=inp.value.trim();if(!name)return;
    const base=state.projects.find(x=>x.id==='movileni')||state.projects[0]; // reuse the Movileni structure, emptied
    const tables=base?JSON.parse(JSON.stringify(base.tables)).map(t=>({...t,id:uid(),hl:0,todo:'',path:t.hasPath?'':undefined,
      rows:t.rows.map((r,ri)=>r.map((c,ci)=>{const keep=(t.header&&ri===0)||(t.labelCol&&ci===0);const n={v:keep?c.v:''};if(c.k)n.k=c.k;return n}))})):[];
    const p={id:uid(),name,folder:'',photo:'',upd:false,updAt:'',updated:new Date().toISOString().slice(0,10),tables,
      coords:base?{cols:[...base.coords.cols],rows:[]}:{cols:['User label','Y (east)','X (north)','Z [m]'],rows:[]}};
    state.projects.push(p);save();closeModal();openProject(p.id);
  };
  inp.addEventListener('keydown',e=>{if(e.key==='Enter')go()});
  modal('New project',[h('p','Name of the wind park. It starts with the same tables as your Movileni summary, empty, ready to fill in.'),inp],[h('button',{class:'btn',onclick:go},'Create project')],true);
  setTimeout(()=>inp.focus(),30);
}
