/* ============ project ============ */
const selSec={};
const secsOf=p=>p.secs&&p.secs.length?p.secs:SECS;
let curChips=null;
function drawChips(p,box){
  const r=lookup(p,'Responsabil'),n=lookup(p,'Avize: next').split('\n')[0];
  box.innerHTML='';
  box.append(h('span',{class:'chip'},'👤 '+(r||'–')),h('span',{class:'chip next'+(n?'':' dim')},'Next: '+(n||'–')));
}
function photoBox(p){
  const box=h('div',{class:'photo'+(p.photo?'':' empty')});
  const inp=h('input',{type:'file',accept:'image/*',style:'display:none',onchange:e=>{take(e.target.files[0]);e.target.value=''}});
  function take(f){
    if(!f||!/^image\//.test(f.type)){toast('Please choose an image file');return}
    const img=new Image(),url=URL.createObjectURL(f);
    img.onload=()=>{const k=Math.min(1,1600/Math.max(img.width,img.height)),cv=document.createElement('canvas');
      cv.width=Math.round(img.width*k);cv.height=Math.round(img.height*k);cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
      p.photo=cv.toDataURL('image/jpeg',.85);URL.revokeObjectURL(url);touch(p);render()};
    img.onerror=()=>toast('Could not read that image');
    img.src=url;
  }
  if(p.photo){box.append(h('div',{class:'bg',style:'background-image:url('+p.photo+')'}),h('img',{src:p.photo,alt:p.name}),
    h('div',{class:'pacts'},h('button',{class:'btn sm',onclick:()=>inp.click()},'Replace photo'),
      h('button',{class:'btn soft sm',onclick:()=>{p.photo='';touch(p);render()}},'Remove')))}
  else box.append(h('button',{class:'pempty',onclick:()=>inp.click()},h('span','📷'),h('b','Add a photo of the project'),h('small','Click here, drop an image, or paste a screenshot (Ctrl+V)')));
  box.addEventListener('dragover',e=>{e.preventDefault();box.classList.add('drag')});
  box.addEventListener('dragleave',()=>box.classList.remove('drag'));
  box.addEventListener('drop',e=>{e.preventDefault();box.classList.remove('drag');take(e.dataTransfer.files[0])});
  box.append(inp);
  return box;
}
function projectView(p){
  const wrap=h('div');
  const chipBox=h('div',{class:'chips inl'});drawChips(p,chipBox);curChips={p,box:chipBox};
  const name=h('div',{class:'name'});
  editable(name,p.name,v=>{p.name=v.trim()||'Untitled';touch(p)});
  name.addEventListener('blur',()=>{if(!popped)render()});
  name.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();name.blur()}});
  wrap.append(h('div',{class:'phead'},
    !popped&&h('button',{class:'btn soft sm',onclick:()=>{view={mode:'home'};render()}},'← Home'),
    name,chipBox,h('div',{class:'sp'}),turbBtn(p,render),
    !popped&&h('button',{class:'btn soft sm',title:'Open this project in its own window',onclick:()=>window.open(location.href.split('#')[0]+'#p='+p.id,'proj_'+p.id,'width=1250,height=880')},'⧉ Pop out')));

  const fbtn=h('button',{class:'btn fbtn'+(p.folder?' ok':''),title:p.folder?'Folder linked':'No folder linked yet',onclick:()=>openPath(p.folder)},h('span',{class:'fck'},'✓'),'📁 Go to project folder');
  const path=h('input',{placeholder:'Paste the project folder path here…',value:p.folder||'',spellcheck:'false',
    oninput:e=>{p.folder=e.target.value.trim();fbtn.classList.toggle('ok',!!p.folder);touch(p)}});
  wrap.append(h('div',{class:'folder'},fbtn,path),photoBox(p));

  const sec=()=>selSec[p.id]||'status';
  const lay=h('div',{class:'projlay'}),tree=h('nav',{class:'tree'}),pane=h('div',{class:'pane'});
  lay.append(tree,pane);wrap.append(lay);
  function drawTree(){
    tree.innerHTML='';tree.append(h('div',{class:'thead'},'Sections'));
    secsOf(p).forEach(s=>{
      const ts=p.tables.filter(t=>t.sec===s.id),on=sec()===s.id,c=hlCount(p,s.id);
      tree.append(h('button',{class:'tnode'+(on?' on':''),onclick:()=>{selSec[p.id]=s.id;drawTree();drawPane()}},
        h('span',{class:'tcar'},ts.length>1?(on?'▾':'▸'):'•'),h('span',{class:'tl'},s.title),
        c.tot?h('span',{class:'tcount'+(c.done===c.tot?' all':'')},c.done+'/'+c.tot):null));
      if(on&&ts.length>1)ts.forEach(t=>tree.append(h('button',{class:'tchild',onclick:()=>{
        const el=document.getElementById('tbl-'+t.id);if(el){el.scrollIntoView({behavior:'smooth',block:'center'});el.classList.remove('flash');void el.offsetWidth;el.classList.add('flash')}}},
        t.title.replace(/^Wind data\s*·\s*/,''))));
    });
  }
  function secTools(){
    const el=h('div',{class:'sectools'},
      h('button',{class:'btn soft sm',onclick:()=>{const n=prompt('Name of the new section');if(!n||!n.trim())return;p.secs=JSON.parse(JSON.stringify(secsOf(p)));const id='s'+uid();p.secs.push({id,title:n.trim()});selSec[p.id]=id;touch(p);render()}},'+ Section'),
      h('button',{class:'btn soft sm',title:'Rename this section',onclick:()=>{const cur=secsOf(p).find(x=>x.id===sec())||secsOf(p)[0];const n=prompt('New name',cur.title);if(!n||!n.trim())return;p.secs=JSON.parse(JSON.stringify(secsOf(p)));p.secs.find(x=>x.id===cur.id).title=n.trim();touch(p);render()}},'✎'),
      h('button',{class:'btn soft sm',title:'Delete this section',onclick:()=>{const cur=secsOf(p).find(x=>x.id===sec())||secsOf(p)[0];if(secsOf(p).length<2){toast('At least one section is needed');return}
        if(!confirm('Delete the section "'+cur.title+'" and its tables?'))return;p.secs=JSON.parse(JSON.stringify(secsOf(p))).filter(x=>x.id!==cur.id);p.tables=p.tables.filter(t=>t.sec!==cur.id);selSec[p.id]=p.secs[0].id;touch(p);render()}},'🗑'));
    return el;
  }
  function drawPane(){
    pane.innerHTML='';
    const s=secsOf(p).find(x=>x.id===sec())||secsOf(p)[0],ts=p.tables.map((t,i)=>[t,i]).filter(([t])=>t.sec===s.id);
    pane.append(h('div',{class:'panehead'},h('h2',s.title),h('button',{class:'btn soft sm',onclick:()=>addTableMenu(p,s)},'+ Add table')));
    if(!ts.length){pane.append(h('div',{class:'empty'},'No tables here yet. Use “+ Add table”.'));return}
    const g=h('div',{class:'tgrid'});
    ts.forEach(([t,i])=>g.append(tableCard(p,t,i,ts.length===1)));
    pane.append(g);
  }
  drawTree();drawPane();tree.append(secTools());
  return wrap;
}


function addTableMenu(p,s){
  const tpls=(state.profile.templates||[]);
  const add=t=>{p.tables.push(Object.assign(JSON.parse(JSON.stringify(t)),{id:uid(),sec:s.id}));touch(p);closeModal();render()};
  const blank={title:'New table',cols:2,header:true,labelCol:false,w:'half',rows:[[{v:'Column 1'},{v:'Column 2'}],[{v:''},{v:''}]]};
  const items=[h('button',{class:'btn soft',onclick:()=>add(blank)},'Blank table')];
  tpls.forEach((t,i)=>items.push(h('div',{class:'row'},h('button',{class:'btn soft',onclick:()=>add(t)},'Template: '+t.title),
    h('button',{class:'ico del',title:'Remove this template',onclick:()=>{tpls.splice(i,1);save();addTableMenu(p,s)}},'🗑'))));
  const std=(typeof TPL_TABLES!=='undefined'?TPL_TABLES:[]);
  std.forEach(t=>items.push(h('button',{class:'btn soft',onclick:()=>add(t)},'Standard: '+t.title)));
  modal('Add a table',[h('div',{class:'tpllist'},...items),h('p',{class:'small'},'Save any table of yours as a template with the 📑 button in its header. Templates are available in every country.')],null,true);
}
function saveTableTemplate(t){
  const c=JSON.parse(JSON.stringify(t));delete c.id;delete c.sec;
  c.rows=c.rows.map((r,ri)=>r.map((x,ci)=>({...x,v:(c.header&&ri===0)||(c.labelCol&&ci===0)?x.v:''})));
  (state.profile.templates=state.profile.templates||[]).push(c);save();toast('Saved as a template: '+t.title);
}
