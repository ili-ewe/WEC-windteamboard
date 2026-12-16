/* ============ Customer support (shared file, no credits) ============ */
let csItems=[],csErr='',csLoaded=false,csTimer=null,csSel=null,csFilter='all',csImgCache={};
const CS_ST=[['new','New'],['proc','Processing'],['done','Solved']];
const csApi=(u,b)=>tbApi(u,Object.assign({path:state.profile.paths.cs},b||{}));
async function csLoad(quiet){
  try{
    const r=await csApi('/api/cs/info');
    if(!r.ok){csErr=r.error;if(!quiet)csDraw();return}
    csErr='';csItems=r.items.sort((a,b)=>b.ts-a.ts);csLoaded=true;
    const el=document.getElementById('csroot');if(el&&!csTyping())csDraw();
    const bd=document.querySelector('.badge2');if(!bd&&csNewCount()&&!el)render();
  }catch(e){csErr='The app could not reach the launcher'}
}
const csTyping=()=>{const a=document.activeElement;return a&&/INPUT|TEXTAREA/.test(a.tagName)&&a.closest&&a.closest('#csroot')};
async function csPush(items){
  const r=await csApi('/api/cs/save',{items});
  if(!r.ok)toast(r.error||'Could not save');
  return r.ok;
}
async function csSend(it){it.mod=Date.now();await csPush([it])}
async function csUploadFiles(files){
  const names=[];
  for(const f of files){
    if(!/^image\//.test(f.type))continue;
    const buf=await f.arrayBuffer();let bin='';const u=new Uint8Array(buf);for(let i=0;i<u.length;i+=0x8000)bin+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));
    const ext=(f.type.split('/')[1]||'png').replace('jpeg','jpg').replace(/[^a-z]/g,'');
    const nm=Date.now().toString(36)+Math.random().toString(36).slice(2,6)+'.'+ext;
    const r=await csApi('/api/cs/img',{name:nm,data:btoa(bin)});
    if(r.ok)names.push(r.name);else toast(r.error)
  }
  return names;
}
function csImg(name){
  const im=h('img',{class:'csimg',alt:name,title:'Click to enlarge'});
  if(csImgCache[name])im.src=csImgCache[name];
  else fetch('/api/cs/img?path='+encodeURIComponent(state.profile.paths.cs)+'&name='+encodeURIComponent(name),{headers:{'X-App':'1'}}).then(r=>r.blob()).then(b=>{csImgCache[name]=URL.createObjectURL(b);im.src=csImgCache[name]}).catch(()=>{});
  im.onclick=()=>{const big=h('img',{src:im.src,style:'max-width:90vw;max-height:80vh'});modal(name,big,null)};
  return im;
}
function csWho(code){const u=WCC_USERS.find(x=>x.code===code);return u?u.code:code||'?'}
const csTime=ts=>{const d=new Date(ts);return String(d.getDate()).padStart(2,'0')+'.'+String(d.getMonth()+1).padStart(2,'0')+'.'+d.getFullYear()+' '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
const CS_EMO=[
['😀','Smileys','😀 😃 😄 😁 😆 😅 😂 🤣 🙂 🙃 😉 😊 😇 🥰 😍 🤩 😘 😋 😛 😜 🤪 😎 🤓 🥳 🤗 🤔 🤭 🤫 😐 😑 😶 🙄 😏 😬 😴 😌 😔 😕 🙁 😮 😲 😳 🥺 😢 😭 😤 😠 😡 🤯 😱 😰 😓 🤒 🤕 🥵 🥶 😵 🤐 🤖'],
['👍','Hands and people','👍 👎 👌 ✌️ 🤞 🤝 🙏 👏 🙌 💪 👋 🤚 ✋ 👀 🧠 👉 👈 👆 👇 ☝️ 🫡 🤷 🤦 🙋 💁 👨‍💻 👩‍💻 🧑‍🔧 👷'],
['💼','Work and objects','💼 📁 📂 📄 📋 📌 📍 📎 📝 ✏️ 🖊️ 📅 📆 ⏰ ⏳ ⌛ 🔍 🔎 🔒 🔓 🔑 🔧 🔨 ⚙️ 🛠️ 💡 🔋 🔌 💻 🖥️ 📱 📧 ✉️ 📞 📊 📈 📉 🗂️ 🗃️ 📦 🧾 📷 🖼️ 🗺️ 🧭'],
['✅','Symbols','✅ ❌ ✔️ ✖️ ❗ ❓ ‼️ ⚠️ 🚫 ⛔ 🆗 🆕 🔥 ⭐ 🌟 ✨ 💯 💥 🎯 🏁 🚩 🔔 🔕 ♻️ ➕ ➖ ➡️ ⬅️ ⬆️ ⬇️ 🔄 🔁 🔜 🔙 ❤️ 💚 💙 💛 🟢 🟡 🔴 🔵'],
['🌬️','Wind, weather, places','🌬️ 🌪️ 💨 ☀️ 🌤️ ⛅ ☁️ 🌧️ ⛈️ ❄️ ☃️ 🌈 🌡️ 💧 🌊 🌍 🌎 🌏 🌱 🌳 ⛰️ 🏔️ 🏞️ 🏗️ 🏭 🏡 🚧 🚜 🚚 ✈️ ⚡ 🔆 🧊'],
['🎉','Celebrate and food','🎉 🎊 🎁 🏆 🥇 🏅 🍀 ☕ 🍵 🍕 🍔 🍎 🍪 🍰 🍫 🍺 🥂 🎵 🎶 🐞 🐛 🦋 🐱 🐶']
];
function csCompose(ph,onsend,withTitle){
  let files=[];
  const title=withTitle&&h('input',{class:'tbin',placeholder:'Short title'});
  const ta=h('textarea',{class:'tbcom csta',rows:3,placeholder:ph});
  const thumbs=h('div',{class:'csthumbs'});
  const add=fl=>{files=files.concat([...fl].filter(f=>/^image\//.test(f.type)));thumbs.innerHTML='';files.forEach(f=>thumbs.append(h('img',{class:'csimg sm',src:URL.createObjectURL(f)})))};
  ta.addEventListener('paste',e=>{const fl=[...(e.clipboardData&&e.clipboardData.files||[])];if(fl.length){e.preventDefault();add(fl)}});
  const fin=h('input',{type:'file',accept:'image/*',multiple:true,style:'display:none',onchange:e=>{add(e.target.files);e.target.value=''}});
  let lastEl=ta;ta.addEventListener('focus',()=>{lastEl=ta});if(title)title.addEventListener('focus',()=>{lastEl=title});
  const emoPan=h('div',{class:'emopan',style:'display:none'});
  const emoPut=em=>{const el=lastEl,a=el.selectionStart==null?el.value.length:el.selectionStart,b=el.selectionEnd==null?a:el.selectionEnd;el.value=el.value.slice(0,a)+em+el.value.slice(b);const c=a+em.length;el.focus();try{el.setSelectionRange(c,c)}catch(_){}};
  const emoTab=(i)=>{emoPan.innerHTML='';
    const bar=h('div',{class:'emotabs'},CS_EMO.map((g,j)=>h('button',{type:'button',class:'emot'+(j===i?' on':''),title:g[1],onclick:()=>emoTab(j)},g[0])));
    emoPan.append(bar,h('div',{class:'emogrid'},Array.from(CS_EMO[i][2].replace(/\s+/g,' ').trim().split(' ')).map(em=>h('button',{type:'button',class:'emob',onclick:()=>emoPut(em)},em))))};
  const emoBtn=h('button',{type:'button',class:'btn soft sm',title:'Emoji',onclick:()=>{const on=emoPan.style.display==='none';emoPan.style.display=on?'':'none';if(on)emoTab(0)}},'😊 Emoji');
  const send=h('button',{class:'btn sm',onclick:async()=>{
    if(!ta.value.trim()&&!files.length)return;if(withTitle&&!title.value.trim()){toast('Add a short title');return}
    send.disabled=true;const imgs=await csUploadFiles(files);
    await onsend({title:title&&title.value.trim(),text:ta.value.trim(),images:imgs});
    send.disabled=false;
  }},'Send');
  return h('div',{class:'cscomp'},title,ta,emoPan,thumbs,h('div',{class:'row'},send,h('button',{class:'btn soft sm',onclick:()=>fin.click()},'📎 Add image'),emoBtn,h('span',{class:'small'},'You can also paste a screenshot with Ctrl+V.'),fin));
}
function csView(){
  const wrap=h('div',{id:'csroot'});
  if(!csTimer)csTimer=setInterval(()=>{if(view.mode==='cs'&&document.getElementById('csroot')&&!document.hidden)csLoad(true);else if(SERVER&&state.profile.done&&!poppedV&&!popped&&!poppedApp&&!document.hidden)csLoad(true)},8000);
  if(!csLoaded&&!csErr)csLoad();
  csDraw(wrap);return wrap;
}
function csDraw(w){
  const wrap=w||document.getElementById('csroot');if(!wrap)return;
  wrap.innerHTML='';
  wrap.append(pageHead('Customer support','Questions, problems and ideas for the app. Everyone with the app sees this list and it updates by itself.','cs',[
    h('button',{class:'btn soft sm',onclick:()=>csLoad()},'↻ Refresh'),h('button',{class:'btn sm',onclick:csNewModal},'+ New request')]));
  if(csErr){wrap.append(h('div',{class:'tbmsg bad'},csErr),h('p',{class:'small'},'Check Settings › Shared files. If the file does not exist yet, press “Create customer support file”.'));return}
  const cols=h('div',{class:'cscols'});
  CS_ST.forEach(([k,l])=>{
    const list=csItems.filter(i=>(i.status||'new')===k);
    const col=h('div',{class:'cscol'},h('h3',tr(l),h('span',{class:'chip'},String(list.length))));
    list.forEach(i=>col.append(h('div',{class:'cscard'+(csSel===i.id?' sel':''),onclick:()=>{csSel=i.id;csDraw()}},
      h('b',i.title||'(no title)'),h('div',{class:'small'},csWho(i.by)+' · '+csTime(i.ts)+((i.replies||[]).length?' · '+i.replies.length+' '+tr('replies'):'')))));
    if(!list.length)col.append(h('div',{class:'empty small'},'Nothing here'));
    cols.append(col);
  });
  wrap.append(cols);
  const it=csItems.find(i=>i.id===csSel);
  if(it){
    const box=h('div',{class:'card csdetail'});
    box.append(h('div',{class:'row'},h('h2',it.title),h('span',{class:'sp'}),CS_ST.map(([k,l])=>h('button',{class:'btn sm'+((it.status||'new')===k?'':' soft'),onclick:async()=>{it.status=k;await csSend(it);csDraw();render()}},tr(l))),
      (it.by===state.profile.user)&&h('button',{class:'btn soft sm',onclick:async()=>{if(!confirm('Delete this request for everyone?'))return;await csApi('/api/cs/save',{deleted:[it.id]});csItems=csItems.filter(x=>x!==it);csSel=null;csDraw()}},'🗑')),
      h('div',{class:'small'},csWho(it.by)+' · '+csTime(it.ts)),
      h('p',{class:'cstext'},it.text||''),csTrans((it.title?it.title+'\n\n':'')+(it.text||''),'i'+it.id),h('div',{class:'csimgs'},(it.images||[]).map(csImg)));
    (it.replies||[]).forEach(r=>box.append(h('div',{class:'csrep'+(r.by===state.profile.user?' mine':'')},h('div',{class:'small'},csWho(r.by)+' · '+csTime(r.ts)),
      h('p',{class:'cstext'},r.text||''),csTrans(r.text||'','r'+r.id),h('div',{class:'csimgs'},(r.images||[]).map(csImg)))));
    box.append(csCompose('Write a reply…',async o=>{
      it.replies=(it.replies||[]).concat([{id:uid(),by:state.profile.user,ts:Date.now(),mod:Date.now(),text:o.text,images:o.images}]);
      if((it.status||'new')==='new'&&it.by!==state.profile.user)it.status='proc';
      await csSend(it);csDraw();
    }));
    wrap.append(box);
  }
  trTree(wrap);
}
function csNewModal(){
  const c=csCompose('Describe the question or problem…',async o=>{
    const it={id:uid(),by:state.profile.user,ts:Date.now(),mod:Date.now(),title:o.title,text:o.text,images:o.images,status:'new',replies:[]};
    await csSend(it);csItems.unshift(it);csSel=it.id;closeModal();csDraw();render();
  },true);
  modal('New request',c,null);
}
