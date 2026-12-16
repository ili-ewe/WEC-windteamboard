import os
import re,glob,json
TEMPLATE="template.html"
ORIG="default_projects_orig.json"
LOGOGLOB="logo.svg"
d=json.load(open(ORIG,encoding="utf8"))
d["projects"]=[p for p in d["projects"] if p["id"]!="independenta-dumbraveni"]
json.dump(d,open("default_projects.json","w",encoding="utf8"),ensure_ascii=False)
t=open(TEMPLATE,encoding="utf8").read()
R=lambda f:open(f,encoding="utf8").read()
def between(a,b,new):
    global t
    i=t.index(a);j=t.index(b,i)
    assert i<j,(a,b)
    t=t[:i]+new+t[j:]
def rep(a,b):
    global t
    assert t.count(a)==1,a[:70]
    t=t.replace(a,b)
rep("return window.matchMedia&&matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'","return 'light'")
rep("const pname=id=>{const p=proj(id);return p?p.name:(id?'(deleted project)':'(no project selected)')};","const pname=planPName;planNeedTb();")
rep("""      const sel=h('select',{class:'psel',onchange:ev=>{e.project=ev.target.value;save();drawSide()}},
        h('option',{value:''},'Select project…'),state.projects.map(p=>h('option',{value:p.id},p.name)));
      sel.value=e.project||'';""","      const sel=planSelect(e,()=>{save();drawSide();tbUpdChips()});")
rep("const pn=id=>{const p=proj(id);return p?p.name:(id?'(deleted project)':'(no project selected)')};","const pn=planPName;")
rep("<title>Wind Park Projects</title>",'<title>Wind Park Projects</title>\n<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link href="https://fonts.googleapis.com/css2?family=Lora:wght@400;500;600;700&display=swap" rel="stylesheet">')
t=re.sub(r"<style>.*?</style>",lambda m:R("css3.txt").strip(),t,count=1,flags=re.S)
between("/* ============ data ============ */","/* ============ helpers ============ */",R("data.js"))
between("/* ============ migration of saved data","/* ============ planning ============ */",R("migrate.js"))
between("/* ============ home ============ */","function exportBackup(){",R("home.js"))
between("/* ============ project ============ */","/* drag & drop to reorder",R("project.js"))
between("function tableCard(p,t,ti){","/* the \"Layout curent Windpro\" cell",R("table.js"))
rep("""function render(){
  const app=document.getElementById('app');app.innerHTML='';
  if(!popped)app.append(topbar());
  const m=h('main');app.append(m);
  if(view.mode==='planning'&&!popped)m.append(planningView());
  else if(view.mode==='project'&&proj(view.id))m.append(projectView(proj(view.id)));
  else {view={mode:'home'};m.append(homeView())}
}""","""let lastKey='';
function setTopH(){const tp=document.querySelector('.top');document.documentElement.style.setProperty('--topH',(tp?tp.offsetHeight:0)+'px')}
function render(){
  const y=window.scrollY,app=document.getElementById('app');app.innerHTML='';
  if(!popped)app.append(topbar());
  const m=h('main');app.append(m);
  if(view.mode==='planning'&&!popped)m.append(planningView());
  else if(view.mode==='project'&&proj(view.id))m.append(projectView(proj(view.id)));
  else {view={mode:'home'};m.append(homeView())}
  const key=view.mode+':'+(view.id||'');
  if(key===lastKey)window.scrollTo(0,y);
  lastKey=key;setTopH();
}""")
_VER=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"VERSION")).read().strip()
_mods="const WCC_VERSION='"+_VER+"';\n"+"\n".join(R(f) for f in ["pals.js","core.js","shell.js","tbview.js","cs.js","handover.js","help.js","planext.js","projx.js"])
_ro=json.load(open("default_projects.json",encoding="utf8"))["projects"]
_tpl=[x for x in json.loads(json.dumps(_ro[0]["tables"]))]
for _t in _tpl:
    _t.pop("id",None);_t["sec"]=_t.get("sec") or "status"
    _t["rows"]=[[dict(c,v=c["v"] if ((_t.get("header") and ri==0) or (_t.get("labelCol") and ci==0)) else "") for ci,c in enumerate(r)] for ri,r in enumerate(_t["rows"])]
_DEV=["Permits","Permits: Next","Project manager","Turbine type","# Final layout","# Current layout","Current layout Windpro","How many more needed to reach ATR?","Average height [m]","Competitors (layout Windpro)"]
for _t in _tpl:
    if re.match(r"status dezvoltare|development",_t.get("title",""),re.I):
        _t["title"]="Development";_t["sec"]="status"
        _t["rows"]=[[{"v":l},({"v":"","k":"coord"} if l.startswith("Current layout W") else {"v":""})] for l in _DEV]
_mods=_mods.replace("__RO_SEED__",json.dumps(_ro,ensure_ascii=False)).replace("__TPL__",json.dumps(_tpl,ensure_ascii=False))
between("/* keep several windows (popped-out projects) in sync */","</script>",_mods+"""/* keep several windows (popped-out projects) in sync */
function adopt(str){
  let inc;try{inc=JSON.parse(str)}catch(_){return}
  if(!inc||!inc.profile||!inc.countries)return;
  const swap=(keep)=>{state=inc;normalizeState();if(keep){state.scalers=keep;state.countries[state.profile.current].scalers=keep}};
  if(poppedApp==='scaler'){swap();return}
  if(document.querySelector('.sclwrap')){swap(state.scalers);return}
  const a=document.activeElement;
  if(a&&(a.isContentEditable||a.tagName==='INPUT'||a.tagName==='TEXTAREA')||document.getElementById('ov')){const mine=state.scalers;swap(mine);return}
  swap();render();
}
window.addEventListener('storage',e=>{if(!SERVER&&e.key===KEY&&e.newValue)adopt(e.newValue)});
if(bc)bc.onmessage=e=>adopt(e.data);
if(SERVER){const ping=wccPing;ping();setInterval(ping,4000);document.addEventListener('visibilitychange',ping);if(!poppedApp)addEventListener('pagehide',()=>{try{fetch('/api/bye',{method:'POST',keepalive:true,headers:{'X-App':'1'},body:'{}'})}catch(e){}})}
window.addEventListener('resize',setTopH);
render();
""")

# ---- i18n patch ----
mo=re.search(r"const MONTHS=\[.*?\];\nconst WDAYS=\[.*?\];",t,flags=re.S)
assert mo
t=t[:mo.start()]+open("i18n.js",encoding="utf8").read()+t[mo.end():]
def rep(a,b_):
    global t
    assert t.count(a)==1,a
    t=t.replace(a,b_)
rep("function touch(p){p.updated=new Date().toISOString().slice(0,10);save()}","function touch(p){p.updated=new Date().toISOString().slice(0,10);try{coordSync(p)}catch(_){}save()}")
rep("h('div',{class:'coordhead'},first,h('button',{class:'btn green sm',onclick:()=>coordModal(p)},'📍 See current coordinates')),rest);","h('div',{class:'coordhead'},first,coordBtnBox(p)),rest);")
rep("""const lookup=(p,label)=>{
  for(const t of p.tables)for(const r of t.rows)
    if(r[0]&&r[0].v.trim().toLowerCase()===label.toLowerCase())return (r[1]&&r[1].v)||'';
  return '';
};""","""const LBL_RE={'responsabil':/^(responsabil|responsible|project manager)\\b/i,'# turbine layout curent':/^#.*(curent|current)/i,'avize: next':/^(avize|permits?)\\b.*next/i};
const lookup=(p,label)=>{
  const re=LBL_RE[label.toLowerCase()];
  for(const t of p.tables)for(const r of t.rows)
    if(r[0]&&(re?re.test(r[0].v.trim()):r[0].v.trim().toLowerCase()===label.toLowerCase()))return (r[1]&&r[1].v)||'';
  return '';
};""")
rep("[['Date','Interval','Project','Task','Hours']]","[['Date','Interval','Project','Task','Hours'].map(tr)]")
rep("['Project',...asc.map(perLabel),'Total']","[tr('Project'),...asc.map(perLabel),tr('Total')]")
rep("['Total',...asc.map(o=>o.tot)","[tr('Total'),...asc.map(o=>o.tot)")
rep("aoa_to_sheet(sum),'Summary')","aoa_to_sheet(sum),tr('Summary'))")
rep("aoa_to_sheet(ent),'Entries')","aoa_to_sheet(ent),tr('Entries'))")
rep("XLSX.writeFile(wb,'Hours history.xlsx'","XLSX.writeFile(wb,tr('Hours history')+'.xlsx'")
rep("download:'Hours history.csv'","download:tr('Hours history')+'.csv'")
_sc=open("scaler.js",encoding="utf8").read()
rep("/* ============ view state ============ */",_sc+"\n"+open("board.js",encoding="utf8").read()+"\n/* ============ view state ============ */")
rep("window.addEventListener('resize',setTopH);\nrender();","window.addEventListener('resize',setTopH);\nrender();mountApps();")
rep("const popped=new URLSearchParams(location.hash.slice(1)).get('p');","const popped=new URLSearchParams(location.hash.slice(1)).get('p');\nconst poppedApp=new URLSearchParams(location.hash.slice(1)).get('a');\nconst poppedV=new URLSearchParams(location.hash.slice(1)).get('v');")
rep("let view=popped?{mode:'project',id:popped}:{mode:'home'};","let view=popped?{mode:'project',id:popped}:poppedV?{mode:poppedV}:{mode:'home'};")
rep("if(!popped)app.append(topbar());","if(!popped&&!poppedV)app.append(topbar());")
rep("else if(view.mode==='project'&&proj(view.id))m.append(projectView(proj(view.id)));","else if(view.mode==='teamboard')m.append(tbView());\n  else if(view.mode==='apps')m.append(appsView());\n  else if(view.mode==='cs')m.append(csView());\n  else if(view.mode==='project'&&proj(view.id))m.append(projectView(proj(view.id)));")
rep("lastKey=key;setTopH();","lastKey=key;setTopH();applyAppearance();if(!state.profile.done&&!poppedApp&&!poppedV&&!popped)wizard();")
rep("function render(){\n  const y=window.scrollY,app=document.getElementById('app');app.innerHTML='';","function render(){\n  const y=window.scrollY,app=document.getElementById('app');app.innerHTML='';\n  if(poppedApp==='scaler'){app.append(scalerStandalone());lastKey='';return}")
rep("render();mountApps();","render();if(!poppedApp)mountApps();")
rep("function closeModal(){const o=document.getElementById('ov');if(o)o.remove()}","function closeModal(){const o=document.getElementById('ov');if(o){o.remove();if(typeof scDirty!=='undefined'&&scDirty){scDirty=false;render()}}}")
rep("window.addEventListener('resize',setTopH);\nrender();if(!poppedApp)mountApps();","window.addEventListener('resize',setTopH);\nscSyncAll();render();if(!poppedApp)mountApps();")
rep("P.entries.splice(P.entries.indexOf(e),1);save();drawMain();drawSide()}},'✕')));","P.entries.splice(P.entries.indexOf(e),1);save();drawMain();drawSide()}},'✕'),tbEntryRow(e),hoRow(e)));")
rep("fit(ev.target);save()}});","fit(ev.target);save();tbUpdChips()}});")
rep("oninput:ev=>{e.hours=parseHours(ev.target.value);save();drawSide();upd()}});","oninput:ev=>{e.hours=parseHours(ev.target.value);save();drawSide();upd();tbUpdChips()}});")
rep("h('button',{class:'btn sm',onclick:historyModal},'🕘 See history')));","...tbHeadBits(),h('button',{class:'btn sm',onclick:historyModal},'🕘 See history')));")
import base64
_ic=base64.b64encode(open("appicon.svg","rb").read()).decode()
if 'rel="icon"' in t: t=re.sub(r'<link rel="icon"[^>]*>','',t)
t=t.replace("<head>",'<head>\n<link rel="icon" type="image/x-icon" href="/icon.ico?v=5">\n<link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,'+_ic+'">',1)
open("_built_template.html","w",encoding="utf8").write(t)
svg=open(glob.glob(LOGOGLOB)[0],encoding="utf8").read()
svg=re.sub(r"<\?xml.*?\?>","",svg);svg=re.sub(r"<!--.*?-->","",svg,flags=re.S).strip()
open("app.html","w",encoding="utf8").write(t.replace("__LOGO__",svg))
print("built",len(t))
