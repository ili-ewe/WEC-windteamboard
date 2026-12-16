/* ============ coordinates helpers: turbine count and average height ============ */
const coordN=new Map();
const AVGH_RE=/^(inaltime medie|înălțime medie|average height)/i;
function coordZIdx(c){return (c.cols||[]).findIndex(n=>/^z(\s|\[|$)/i.test(String(n).trim()))}
function coordAvgZ(p){
  const c=p.coords;if(!c||!Array.isArray(c.rows)||!c.rows.length)return null;
  const zi=coordZIdx(c);if(zi<0)return null;
  const z=c.rows.map(r=>parseFloat(String(r[zi]==null?'':r[zi]).replace(/\s/g,'').replace(',','.'))).filter(x=>isFinite(x));
  if(!z.length)return null;
  return {val:String(Math.round(z.reduce((a,b)=>a+b,0)/z.length*10)/10),sig:z.length+':'+z.join('|')};
}
/* the "Average height" cell follows the coordinates; a value typed by hand is only replaced when the coordinates change */
function coordSync(p){
  const c=p&&p.coords;if(!c||!Array.isArray(c.rows))return;
  const n=c.rows.length;
  if(coordN.has(p.id)&&coordN.get(p.id)!==n)scDirty=true;
  coordN.set(p.id,n);
  const a=coordAvgZ(p);if(!a)return;
  let cell=null;
  for(const t of p.tables)for(const r of t.rows)if(!cell&&r[0]&&AVGH_RE.test(String(r[0].v).trim())&&r[1])cell=r[1];
  if(!cell)return;
  if(c.avgSig===a.sig)return;
  const first=c.avgSig===undefined;
  c.avgSig=a.sig;
  if(first&&String(cell.v||'').trim())return;
  if(cell.v!==a.val){cell.v=a.val;scDirty=true}
}
function coordBtnBox(p){
  const n=(p.coords&&p.coords.rows||[]).length;coordN.set(p.id,n);
  return h('span',{class:'coordbtns'},h('button',{class:'btn green sm',onclick:()=>coordModal(p)},'📍 See current coordinates'),
    h('span',{class:'chip coordn'},n+' '+(n===1?'turbine':'turbines')));
}
