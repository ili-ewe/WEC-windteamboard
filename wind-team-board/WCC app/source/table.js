function pathBar(owner,obj,label){
  const inp=h('input',{placeholder:label,value:obj.path||'',spellcheck:'false',oninput:e=>{obj.path=e.target.value.trim();touch(owner)}});
  return h('div',{class:'pathbar'},h('button',{class:'btn sm',onclick:()=>openPath(obj.path)},'📂 Open'),inp);
}
function pathCell(p,cell){
  const inp=h('input',{placeholder:'folder path…',value:cell.v||'',spellcheck:'false',oninput:e=>{cell.v=e.target.value.trim();touch(p)}});
  return h('div',{class:'cell pathc'},inp,h('button',{class:'ico',title:'Open this folder',onclick:()=>openPath(cell.v)},'📂'));
}
function hlButton(p,r){
  const v=rowHl(r),b=h('button',{class:'hlbtn '+(v===2?'done':v===1?'pend':'none'),
    title:v===0?'Mark this line as something to update':v===1?'To update. Click when it is updated':'Updated. Click to remove the mark',
    onclick:()=>cycleHl(p,r)});
  b.innerHTML=turbSVG(v===2?'green':v===1?'orange':'none');
  return b;
}

function tableCard(p,t,ti,force){
  const card=h('div',{class:'card '+((t.w==='full'||force)?'full':''),id:'tbl-'+t.id});
  const title=h('div',{class:'ttitle'});editable(title,t.title,v=>{t.title=v;touch(p)});
  title.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();title.blur()}});
  const mv=d=>{const same=p.tables.map((x,i)=>x.sec===t.sec?i:-1).filter(i=>i>=0),j=same[same.indexOf(ti)+d];
    if(j==null)return;[p.tables[ti],p.tables[j]]=[p.tables[j],p.tables[ti]];touch(p);render()};
  card.append(h('div',{class:'chead'},title,h('div',{class:'acts'},
    h('button',{class:'ico',title:'Move up',onclick:()=>mv(-1)},'↑'),
    h('button',{class:'ico',title:'Move down',onclick:()=>mv(1)},'↓'),
    h('button',{class:'ico',title:t.w==='full'?'Make half width':'Make full width',onclick:()=>{t.w=t.w==='full'?'half':'full';touch(p);render()}},'↔'),
    h('button',{class:'ico',title:'Save this table as a template',onclick:()=>saveTableTemplate(t)},'📑'),
    h('button',{class:'ico',title:t.header?'First row is not a header':'Use first row as header',onclick:()=>{t.header=!t.header;touch(p);render()}},'H'),
    h('button',{class:'ico',title:t.hasPath?'Remove the folder box':'Add a folder path box',onclick:()=>{t.hasPath=!t.hasPath;if(t.path==null)t.path='';touch(p);render()}},'📁'),
    h('button',{class:'ico del',title:'Delete table',onclick:()=>{if(confirm('Delete table "'+t.title+'"?')){p.tables.splice(ti,1);touch(p);render()}}},'🗑'))));
  const tv=t.hl||0,tb0=h('button',{class:'hlbtn tblhl '+(tv===2?'done':tv===1?'pend':'none'),
    title:tv===0?'Mark this table as something to update':tv===1?'To update. Click when it is updated':'Updated. Click to remove the mark',onclick:()=>cycleTbl(p,t)});
  tb0.innerHTML=turbSVG(tv===2?'green':tv===1?'orange':'none');
  const todo=h('input',{placeholder:'Section notes',value:t.todo||'',spellcheck:'true',
    oninput:e=>{t.todo=e.target.value;touch(p)}});
  card.append(h('div',{class:'todobar'+(tv===1?' pend':tv===2?' done':'')},tb0,todo));
  if(t.hasScaler)card.append(scalerList(p,t));
  if(/(^|·)\s*MCP\s*$/i.test(t.title||''))card.append(mcpList(p,t));
  if(t.hasPath)card.append(pathBar(p,t,'Paste the folder path for this table here…'));

  const tb=h('table',{class:'t'});
  const ctl=h('tr');ctl.append(h('td'));
  for(let c=0;c<t.cols;c++)ctl.append(colCtl(t,c,{
    move:(f,to)=>{t.rows.forEach(r=>{const [x]=r.splice(f,1);r.splice(to,0,x)});touch(p);render()},
    ins:()=>{t.rows.forEach((r,ri)=>r.splice(c+1,0,{v:t.header&&ri===0?'New column':''}));t.cols++;touch(p);render()},
    del:()=>{if(t.cols<=1)return;if(confirm('Delete this column?')){t.rows.forEach(r=>r.splice(c,1));t.cols--;touch(p);render()}}}));
  ctl.append(h('td'));tb.append(ctl);
  t.rows.forEach((r,ri)=>{
    const tr=h('tr',{class:'hl'+rowHl(r)});
    tr.append(h('td',{class:'hlc'},hlButton(p,r)));
    r.forEach((cell,ci)=>{
      const cls='cell'+(t.header&&ri===0?' hdr':(t.labelCol&&ci===0?' lab':''));
      let inner;
      if(cell.k==='coord')inner=coordCell(p,cell);
      else if(cell.k==='path'&&!(t.header&&ri===0))inner=pathCell(p,cell);
      else inner=editable(h('div',{class:cls}),cell.v,v=>{cell.v=v;touch(p);if(curChips&&curChips.p===p)drawChips(p,curChips.box)});
      tr.append(h('td',inner));
    });
    tr.append(rowCtl(tr,t,ri,{
      move:(f,to)=>{const [x]=t.rows.splice(f,1);t.rows.splice(to,0,x);touch(p);render()},
      ins:()=>{t.rows.splice(ri+1,0,blankRow(t));touch(p);render()},
      del:()=>{if(t.rows.length<=1)return;t.rows.splice(ri,1);touch(p);render()}}));
    tb.append(tr);
  });
  card.append(h('div',{class:'twrap'},tb),h('div',{class:'cfoot'},
    h('button',{class:'btn soft sm',onclick:()=>{t.rows.push(blankRow(t));touch(p);render()}},'+ Row'),
    h('button',{class:'btn soft sm',onclick:()=>{t.cols++;t.rows.forEach((r,ri)=>r.push({v:t.header&&ri===0?'New column':''}));touch(p);render()}},'+ Column')));
  return card;
}

