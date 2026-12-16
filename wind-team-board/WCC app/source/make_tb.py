import re
t=open("src/board_src.html",encoding="utf8").read()
def rep(a,b):
    global t
    assert t.count(a)==1,a[:60]
    t=t.replace(a,b)
def cut(start,end,new):
    global t
    i=t.index(start);j=t.index(end,i);t=t[:i]+new+t[j:]
# 1) file layer -> launcher
cut("async function readFile()","async function syncFile(write)","""const Q=new URLSearchParams(location.search),TBPATH=Q.get('path')||'',RO=Q.get('ro')==='1';
if(RO)document.documentElement.classList.add('ro');
if(Q.get('dark')==='1')document.addEventListener('DOMContentLoaded',()=>document.body.classList.add('dark'));
async function readFile(){const r=await fetch('/api/tb/raw?path='+encodeURIComponent(TBPATH),{headers:{'X-App':'1'}});if(!r.ok)throw new Error('The shared file cannot be reached');return await r.text()}
async function writeFile(text){
  if(RO)return;
  const r=await fetch('/api/tb/write',{method:'POST',headers:{'X-App':'1'},body:JSON.stringify({path:TBPATH,text})}).then(x=>x.json());
  if(!r.ok)throw new Error(r.error||'write failed');
}
""")
cut("async function useHandle(h)","let renderPending","""async function useHandle(h){return true}
async function connectFile(){await syncFile(false)}
async function createFile(){await syncFile(true)}
async function initFile(){
  fileHandle={name:'team-board-data.json'};
  await syncFile(false);
  setInterval(()=>syncFile(false),5000);
}
""")
rep("function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} syncFile(true); }",
    "function save() { if(RO)return; try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} syncFile(true); }")
# read-only: never persist, never push
rep("try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {}\n    setSync('ok'","if(!RO){try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {}}\n    setSync('ok'")
rep("const out = JSON.stringify(store); if (out !== txt) {","const out = JSON.stringify(store); if (!RO && out !== txt) {")
# 2) chrome of the board is replaced by the app's own
rep("</style>\n</head>","""
header{padding:10px 28px!important}header h1{font-size:18px!important}#syncLine,#banner,#syncBtn{display:none!important}
.rob{display:none;background:#F8B323;color:#041E42;padding:8px 28px;font-weight:700}
html.ro .rob{display:block}
html.ro main input:not(#search):not([id^=f]),html.ro main textarea,html.ro main select:not([id^=f]),html.ro .toolbar>button,html.ro [onclick*=addHours],html.ro [onclick*=delProject],html.ro [onclick*=removeFromBoard],html.ro [onclick*=dupProject]{pointer-events:none;opacity:.55}
</style>
</head>""")
rep("<div class=\"banner\" id=\"banner\">","<div class=\"rob\">Meeting mode: this view is read-only. Nothing you click here is saved.</div>\n<div class=\"banner\" id=\"banner\">")
# the text on the board stays as is; app gives the status
rep("window.addEventListener('focus', () => syncFile(false));","window.addEventListener('focus', () => syncFile(false));\nwindow.addEventListener('message',e=>{if(e.data==='wpp-sync')syncFile(false)});")
open("teamboard.html","w",encoding="utf8").write(t)
print("teamboard.html",len(t))
