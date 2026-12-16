/* ============ migration of saved data to the newest structure ============ */
const SECS=[
  {id:'status',title:'Development'},
  {id:'turb',title:'Turbine operational specifications and windpro details'},
  {id:'wind',title:'Wind data'},
  {id:'park',title:'Park calculations'},
  {id:'other',title:'Other Windpro Objects'}];
let MIGQ=false;
/* "Development" section: English first column, the Botosani template rows. Never changes a value, only labels, and adds missing rows (Romania). */
function devSync(p,addRows){
  const DEV_T=['Permits','Permits: Next','Project manager','Turbine type','# Final layout','# Current layout','Current layout Windpro','How many more needed to reach ATR?','Average height [m]','Competitors (layout Windpro)'];
  const DEV_MAP=[[/^(avize|permits?)(\s*:\s*(curent|current))?$/i,0],[/^(avize|permits?)\s*:\s*next$/i,1],[/^(responsabil|responsible|project manager)$/i,2],[/^turbine type$/i,3],
    [/^#\s*(turbine layout final|final layout)$/i,4],[/^#\s*(turbine layout curent|current layout)$/i,5],[/^(layout curent windpro|current layout windpro)$/i,6],
    [/^(cate ar mai trebui\??|how many more needed.*)$/i,7],[/^(inaltime medie|înălțime medie|average height).*$/i,8],[/^(competitori|competitors).*$/i,9]];
  if(!p||!Array.isArray(p.tables))return;
  if(Array.isArray(p.secs))p.secs.forEach(s=>{if(/^status dezvoltare\s*$/i.test(s.title||''))s.title='Development'});
  const t=p.tables.find(x=>x.sec==='status');
  if(!t||!Array.isArray(t.rows)||(t.cols||0)<2)return;
  if(/^status dezvoltare\s*$/i.test(t.title||''))t.title='Development';
  const at=new Array(DEV_T.length).fill(-1);
  t.rows.forEach((r,ri)=>{
    const lab=String((r[0]&&r[0].v)||'').trim();
    for(const [re,i] of DEV_MAP)if(re.test(lab)){if(at[i]<0){at[i]=ri;if(r[0].v!==DEV_T[i])r[0].v=DEV_T[i]}break}
  });
  if(!addRows)return;
  for(let i=0;i<DEV_T.length;i++){
    if(at[i]>=0)continue;
    let pos=-1;for(let k=i-1;k>=0&&pos<0;k--)if(at[k]>=0)pos=at[k]+1;
    if(pos<0){for(let k=i+1;k<DEV_T.length&&pos<0;k++)if(at[k]>=0)pos=at[k]}
    if(pos<0)pos=t.rows.length;
    const row=Array.from({length:t.cols},(_,ci)=>ci===0?{v:DEV_T[i]}:(i===6&&ci===1?{v:'',k:'coord'}:{v:''}));
    t.rows.splice(pos,0,row);
    for(let k=0;k<at.length;k++)if(at[k]>=pos)at[k]++;
    at[i]=pos;
  }
}
function migrate(){
  let changed=false;
  if(!state.v||state.v<2){
    state.projects.forEach(p=>{
      const wi=p.tables.findIndex(t=>/^wind data/i.test(t.title)&&t.cols===3);
      if(wi>=0){
        const t=p.tables[wi],groups=[[],[],[]];let cur=0;
        t.rows.forEach(r=>{
          const lab=(r[0]&&r[0].v||'').toLowerCase();
          if(/local/.test(lab))cur=0;else if(/long|reanalysis/.test(lab))cur=1;else if(/mcp/.test(lab))cur=2;
          groups[cur].push([r[1]||{v:''},r[2]||{v:''}]);
        });
        const mk=(title,rows,w)=>({id:uid(),title:'Wind data · '+title,cols:2,header:false,labelCol:false,w,
          rows:rows.length?rows:[[{v:''},{v:''}]]});
        p.tables.splice(wi,1,mk('Local data',groups[0],'full'),mk('Long-term reanalysis data',groups[1],'half'),mk('MCP',groups[2],'half'));
      }
      const st=p.tables.find(t=>/^status dezvoltare/i.test(t.title));
      if(st&&!st.rows.some(r=>r[0]&&/^avize:\s*next/i.test(r[0].v.trim()))){
        const ai=st.rows.findIndex(r=>r[0]&&r[0].v.trim().toLowerCase()==='avize');
        if(ai>=0)st.rows.splice(ai+1,0,Array.from({length:st.cols},(_,i)=>({v:i===0?'Avize: next':''})));
      }
    });
    state.v=2;changed=true;
  }
  if(state.v<3){
    // Independenta Dumbraveni is the same park as Deleni
    state.projects=state.projects.filter(p=>!(p.id==='independenta-dumbraveni'||/^independenta/i.test(p.name||'')));
    state.projects.forEach(p=>{
      p.photo=p.photo||'';p.upd=!!p.upd;p.updAt=p.updAt||'';
      p.tables.forEach(t=>{
        const ti=(t.title||'').trim();
        if(!t.sec)t.sec=/^(status|development)/i.test(ti)?'status':/^turbine/i.test(ti)?'turb':/^wind data/i.test(ti)?'wind':/^park/i.test(ti)?'park':'other';
        if(/^turbines$/i.test(ti))t.title='Turbine operational specifications and windpro details';
        if(t.sec==='wind'&&/local data/i.test(ti)&&t.hasPath===undefined){t.hasPath=true;t.path=t.path||''}
        if(t.sec==='park'&&!t.rows.some(r=>r.some(c=>c.k==='path'))){
          t.rows.forEach((r,ri)=>r.push(t.header&&ri===0?{v:'Folder'}:{v:'',k:'path'}));t.cols++;
        }
      });
    });
    state.v=3;changed=true;
  }
  if(!state.planning){
    state.planning={entries:[{id:uid(),date:'2026-11-23',project:'movileni',text:'Scaler ERA5',hours:1}]};changed=true;
  }
  state.projects.forEach(p=>p.tables.forEach(t=>{if(t.hasScaler===undefined&&/long-term reanalysis/i.test(t.title||'')){t.hasScaler=true;t.scaler=t.scaler||'';changed=true}}));
  state.projects.forEach(p=>p.tables.forEach(t=>{
    if(t.eraHdr||!/long-term reanalysis/i.test(t.title||''))return;
    t.eraHdr=true;changed=true;
    const names=['ERA5 used','Last online update'];
    while((t.cols||0)<2){t.rows.forEach(r=>r.push({v:''}));t.cols=(t.cols||0)+1}
    t.rows.forEach(r=>{while(r.length<t.cols)r.push({v:''})});
    const empty=t.rows.length&&t.rows[0].every(c=>!String(c.v||'').trim()&&!c.k);
    if(empty){t.rows[0].forEach((c,i)=>{c.v=names[i]||c.v||''})}
    else{t.rows.unshift(Array.from({length:t.cols},(_,i)=>({v:names[i]||''})))}
    t.header=true;
  }));
  state.projects.forEach(p=>p.tables.forEach(t=>{
    if(t.mcpHdr||!/(^|·)\s*MCP\s*$/i.test(t.title||''))return;
    t.mcpHdr=true;changed=true;
    const names=['MCP','MCP scaler','Comments'];
    while((t.cols||0)<3){t.rows.forEach(r=>r.push({v:''}));t.cols=(t.cols||0)+1}
    t.rows.forEach(r=>{while(r.length<t.cols)r.push({v:''})});
    const empty=t.rows.length&&t.rows[0].every(c=>!String(c.v||'').trim()&&!c.k);
    if(empty){t.rows[0].forEach((c,i)=>{c.v=names[i]||''})}
    else{t.rows.unshift(Array.from({length:t.cols},(_,i)=>({v:names[i]||''})))}
    t.header=true;
  }));
  state.projects.forEach(p=>{
    p.tables.forEach(t=>{if(t.hasScaler&&String(t.scaler||'').trim()){p.scalers=p.scalers||[];p.scalers.push({id:uid(),hub:'',val:String(t.scaler).trim(),src:'manual',at:''});t.scaler='';changed=true}});
    if(!p.scalers){p.scalers=[];changed=true}
    if(!p.mcps){p.mcps=[];changed=true}
  });
  let devLate=false;
  if(state.countries){Object.keys(state.countries).forEach(code=>{const c=state.countries[code];
    if(c&&Array.isArray(c.projects)&&!c.devTpl){c.projects.forEach(p=>devSync(p,code==='RO'));c.devTpl=1;devLate=true}});
    if(devLate)setTimeout(()=>{try{save()}catch(_){}},1500)}
  else if(!state.devSeed){state.projects.forEach(p=>devSync(p,true));state.devSeed=1}
  if(!state.board){state.board={path:'',person:'Georgia Balan',map:{}};changed=true}
  state.board.map=state.board.map||{};
  if(changed&&!MIGQ)save();
}

/* ============ turbine icon + update marks ============ */
function turbSVG(cls){
  const blade='<path d="M16 14 L14.9 3.2 Q16 1.4 17.1 3.2 Z" fill="currentColor"/>';
  return '<svg class="turb '+cls+'" viewBox="0 0 32 32" aria-hidden="true"><path d="M15.1 15.5h1.8L18 30h-4z" fill="currentColor"/>'
    +'<g class="rotor">'+blade+'<g transform="rotate(120 16 14)">'+blade+'</g><g transform="rotate(240 16 14)">'+blade+'</g></g>'
    +'<circle cx="16" cy="14" r="2.1" fill="currentColor"/></svg>';
}
const rowHl=r=>{for(const c of r)if(c.hl)return c.hl;return 0};          // 0 none, 1 to update, 2 updated
const setRowHl=(r,v)=>r.forEach(c=>{if(v)c.hl=v;else delete c.hl});
function hlCount(p,sec){let tot=0,done=0;p.tables.forEach(t=>{if(sec&&t.sec!==sec)return;if(t.hl){tot++;if(t.hl===2)done++}t.rows.forEach(r=>{const v=rowHl(r);if(v){tot++;if(v===2)done++}})});return {tot,done}}
function blankRow(t){
  return Array.from({length:t.cols},(_,ci)=>t.rows.some((r,ri)=>!(t.header&&ri===0)&&r[ci]&&r[ci].k==='path')?{v:'',k:'path'}:{v:''});
}
function cycleTbl(p,t){
  const v=t.hl||0,today=new Date().toISOString().slice(0,10);
  if(v===0){t.hl=1;p.upd=false;p.updAt=''}
  else if(v===1){t.hl=2;const c=hlCount(p);if(c.tot===c.done){p.upd=true;p.updAt=today}}
  else t.hl=0;
  touch(p);render();
}
function cycleHl(p,r){
  const v=rowHl(r),today=new Date().toISOString().slice(0,10);
  if(v===0){setRowHl(r,1);p.upd=false;p.updAt=''}                     // new thing to update: project turns orange
  else if(v===1){setRowHl(r,2);const c=hlCount(p);if(c.tot===c.done){p.upd=true;p.updAt=today}} // all done: green
  else setRowHl(r,0);
  touch(p);render();
}
function turbBtn(p,after){
  const c=hlCount(p),b=h('button',{class:'tbtn '+(p.upd?'ok':'warn'),
    title:p.upd?('Up to date'+(p.updAt?' since '+p.updAt:'')+'. Click if it needs an update again'):'Needs an update. Click when you have updated it',
    onclick:e=>{e.stopPropagation();p.upd=!p.upd;p.updAt=p.upd?new Date().toISOString().slice(0,10):'';save();after()}});
  b.innerHTML=turbSVG(p.upd?'green':'orange')+(c.tot?'<span class="ratio">'+c.done+'/'+c.tot+'</span>':'');
  return b;
}
function openPath(path){
  path=(path||'').trim();
  if(!path){toast('Add the path first');return}
  if(SERVER){
    fetch('/api/open',{method:'POST',headers:{'X-App':'1'},body:JSON.stringify({path})}).then(r=>r.json())
      .then(j=>toast(j.ok?'Opening it…':'Could not open it: '+j.error)).catch(()=>toast('Could not reach the app. Close it and start it again with the .bat file.'));
    return;
  }
  const done=()=>toast('Path copied. In File Explorer press Ctrl+L, paste, Enter');
  (navigator.clipboard?navigator.clipboard.writeText(path):Promise.reject()).then(done).catch(()=>{
    const ta=h('textarea',{style:'position:fixed;opacity:0'},path);document.body.append(ta);ta.select();document.execCommand('copy');ta.remove();done()});
}

