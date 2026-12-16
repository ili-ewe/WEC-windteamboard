/* ============ Apps menu + Scaler calibration ============ */
let scDirty=false;
function scSave(){scDirty=true;scSyncAll();save()}
const APPS=[{id:'scaler',name:'Scaler',run:()=>scalerModal()}];
function mountApps(){
  if(document.getElementById('appsfab'))return;
  const box=h('div',{id:'appsfab',class:'appsfab'});
  const bub=h('div',{class:'abub'},...APPS.map(a=>{
    const ic=h('span',{class:'bi'});
    if(a.icon){ic.innerHTML=a.icon}else ic.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/><circle cx="9" cy="7" r="2.3" fill="var(--card)"/><circle cx="15" cy="12" r="2.3" fill="var(--card)"/><circle cx="8" cy="17" r="2.3" fill="var(--card)"/></svg>';
    return h('button',{class:'bubble',onclick:()=>{box.classList.remove('open');a.run()}},ic,h('span',a.name))}));
  box.append(bub,h('button',{class:'afab',title:'Apps',onclick:()=>box.classList.toggle('open')},'Apps'));
  document.body.append(box);
  document.addEventListener('click',e=>{if(!box.contains(e.target))box.classList.remove('open')});
}
const sNum=v=>{
  if(v==null)return NaN;let s=String(v).replace(/[\s\u00a0']/g,'');if(!s)return NaN;
  const lc=s.lastIndexOf(','),ld=s.lastIndexOf('.');
  if(lc>-1&&ld>-1){s=lc>ld?s.replace(/\./g,'').replace(',','.'):s.replace(/,/g,'')}
  else if(lc>-1)s=s.replace(/,/g,s.indexOf(',')!==lc?'':'.');
  else if(ld>-1&&s.indexOf('.')!==ld)s=s.replace(/\./g,'');
  const n=Number(s);return isFinite(n)?n:NaN;
};
const sFix=(n,d)=>isFinite(n)?n.toFixed(d):'–';
const sGross=n=>isFinite(n)?n.toFixed(1).replace(/\B(?=(\d{3})+(?!\d)\.)/g,' ').replace(/(\d)(?=(\d{3})+\.)/g,'$1 '):'–';
const sSci=d=>{if(!isFinite(d))return '–';if(d===0)return '0';const m=d.toExponential(2),[a,b]=m.split('e'),e=parseInt(b,10);return (d>0?'+':'−')+a.replace('-','')+'E'+(e<0?'−':'+')+String(Math.abs(e)).padStart(2,'0')};
function scalerCalc(c){
  const ref=sNum(c.ref),alpha=sNum(c.alpha)>0?sNum(c.alpha):1.75,tol=(sNum(c.tol)>0?sNum(c.tol):1e-3)/100,refWs=sNum(c.refWs);
  const rows=c.runs.map(r=>{const s=sNum(r.s),a=sNum(r.aep),w=sNum(r.ws);
    return {r,s,a,w,d:(ref>0&&a>0)?a/ref-1:NaN,dw:(isFinite(w)&&isFinite(refWs))?w-refWs:NaN}});
  const valid=rows.filter(x=>x.s>0&&isFinite(x.d));
  const out={ref,alpha,tol,refWs,rows,A:null,B:null,alphaEst:null,best:null,winner:null};
  if(!valid.length)return out;
  const sorted=valid.slice().sort((x,y)=>Math.abs(x.d)-Math.abs(y.d));
  const b=sorted[0];out.best=b;
  out.A=b.s*Math.pow(ref/b.a,1/alpha);
  const o=sorted.find(x=>Math.abs(x.s-b.s)>1e-9);
  if(o){
    const slope=(b.a-o.a)/(b.s-o.s);
    if(slope>0)out.B=b.s+(ref-b.a)/slope;
    const ae=Math.log(b.a/o.a)/Math.log(b.s/o.s);if(isFinite(ae)&&ae>0)out.alphaEst=ae;
  }
  const good=valid.filter(x=>Math.abs(x.d)<=tol);
  out.winner=good.length?good.reduce((p,q)=>Math.abs(q.d)<Math.abs(p.d)?q:p):null;
  return out;
}
const scDone=c=>{const k=scalerCalc(c);return !!k.winner};
let scSel=null;
function scEmpty(c){return !String(c.ref||'').trim()&&!c.runs.some(r=>String(r.aep||'').trim())}
function scalerModal(){
  const body=h('div',{class:'sclwrap'});
  const m=modal('Scaler · ERA5 calibration',body,null);m.classList.add('wide');
  const pb=h('button',{class:'btn soft sm',title:'Open this app in its own window',onclick:()=>{closeModal();window.open(location.href.split('#')[0]+'#a=scaler','scaler_win','width=1200,height=860')}},'⧉ Pop out');
  const hd=m.querySelector('.mhead');hd.insertBefore(pb,hd.lastChild);
  scalerBuild(body);
}
function scalerChipText(p){
  const by={};
  (p.scalers||[]).forEach(e=>{const v=String(e.val||'').trim();if(!v)return;
    const hub=String(e.hub||'').trim().replace(/\s*m$/i,''),at=e.at||'';
    if(!by[hub]||at>=by[hub].at)by[hub]={hub,val:v,at}});
  const l=Object.values(by);if(!l.length)return '';
  if(l.length>1)return 'ERA5 scaler: multiple';
  return 'ERA5 sc.'+(l[0].hub?' '+l[0].hub+'m':'')+': '+l[0].val;
}
function scSyncAll(){
  const oc={};
  (state.projects||[]).forEach(p=>{(p.scalers||[]).forEach(e=>{if(e.src==='app'&&e.c)oc[e.id]=e.c});p.scalers=(p.scalers||[]).filter(e=>e.src!=='app')});
  (state.scalers||[]).forEach(c=>{
    if(!c.useRun)return;const p=state.projects.find(x=>x.id===c.project);if(!p)return;
    const r=c.runs.find(r=>r.id===c.useRun);if(!r||!(sNum(r.s)>0))return;
    p.scalers.push({id:'app_'+c.id,hub:String(c.hub||'').trim(),val:String(r.s).trim(),src:'app',calc:c.id,c:oc['app_'+c.id]||'',at:c.useAt||c.created||''});
  });
}
function mcpChipText(p){
  const by={};
  (p.mcps||[]).forEach(e=>{const v=String(e.val||'').trim();if(!v)return;
    const hub=String(e.hub||'').trim().replace(/\s*m$/i,'');by[hub]={hub,val:v}});
  const l=Object.values(by);if(!l.length)return '';
  if(l.length>1)return 'MCP scaler: multiple';
  return 'MCP sc.'+(l[0].hub?' '+l[0].hub+'m':'')+': '+l[0].val;
}
function mcpList(p,t){
  p.mcps=p.mcps||[];
  const box=h('div',{class:'scllist'});
  const draw=()=>{box.innerHTML='';
    box.append(h('div',{class:'sclhead'},'MCP scalers'));
    p.mcps.forEach(e=>{
      box.append(h('div',{class:'sclrow'},
        h('input',{class:'shub',value:e.hub||'',placeholder:'Hub height [m]',oninput:ev=>{e.hub=ev.target.value;touch(p)}}),
        h('input',{class:'sval',value:e.val||'',placeholder:'Scaler',oninput:ev=>{e.val=ev.target.value;touch(p)}}),
        h('button',{class:'ico del',title:'Remove this scaler',onclick:()=>{p.mcps=p.mcps.filter(x=>x!==e);touch(p);draw()}},'✕')));
    });
    box.append(h('button',{class:'btn soft sm',onclick:()=>{p.mcps.push({id:uid(),hub:'',val:''});touch(p);draw()}},'+ Add scaler'));
  };
  draw();return box;
}
function scalerList(p,t){
  p.scalers=p.scalers||[];
  const box=h('div',{class:'scllist'});
  const draw=()=>{box.innerHTML='';
    box.append(h('div',{class:'sclhead'},'ERA5 scalers'));
    p.scalers.forEach(e=>{
      const app=e.src==='app';
      box.append(h('div',{class:'sclrow'},
        h('input',{class:'shub',value:e.hub||'',placeholder:'Hub height [m]',disabled:app,title:app?'Change it in the Scaler app':'',oninput:ev=>{e.hub=ev.target.value;touch(p)}}),
        h('input',{class:'sval',value:e.val||'',placeholder:'Scaler',disabled:app,title:app?'Change it in the Scaler app':'',oninput:ev=>{e.val=ev.target.value;e.at=new Date().toISOString();touch(p)}}),
        h('span',{class:'chip'+(app?' ok':'')},app?'Added in Scaler app':'Added manually'),
        app?'':h('button',{class:'ico del',title:'Remove this scaler',onclick:()=>{p.scalers=p.scalers.filter(x=>x!==e);touch(p);draw()}},'✕'),
        h('input',{class:'scom',value:e.c||'',placeholder:'Comments',spellcheck:'false',oninput:ev=>{e.c=ev.target.value;touch(p)}})));
    });
    box.append(h('button',{class:'btn soft sm',onclick:()=>{p.scalers.push({id:uid(),hub:'',val:'',src:'manual',at:new Date().toISOString()});touch(p);draw()}},'+ Add scaler'));
  };
  draw();return box;
}
function scalerStandalone(){
  const body=h('div',{class:'sclwrap'});
  const page=h('div',{class:'sclpage'},h('h2','Scaler · ERA5 calibration'),body);
  scalerBuild(body);return page;
}
function scalerBuild(body){
  state.scalers=state.scalers||[];
  state.scalers.forEach(c=>{if(c.tol==='5e-4')c.tol='1e-3'});
  state.scalers=state.scalers.filter(c=>!scEmpty(c)||c.id===scSel);
  const cur=state.scalers.find(c=>c.id===scSel);
  if(!cur)scSel=null;
  const draw=()=>{body.innerHTML='';
    const hist=h('div',{class:'sclhist'}),main=h('div',{class:'sclmain'});body.append(hist,main);
    const drawHist=()=>{hist.innerHTML='';
      hist.append(h('button',{class:'btn sm green',onclick:()=>{
        const pid=view.mode==='project'&&proj(view.id)?view.id:'';
        const c={id:uid(),project:pid,created:new Date().toISOString().slice(0,10),ref:'',refWs:'',alpha:'1.75',tol:'1e-3',runs:[{id:uid(),s:'1',aep:'',ws:''}]};
        state.scalers=state.scalers.filter(x=>!scEmpty(x));state.scalers.push(c);scSel=c.id;scSave();draw()}},'+ New calculation'),
        h('h3','History'));
      const groups={};state.scalers.forEach(c=>(groups[c.project]=groups[c.project]||[]).push(c));
      const ids=Object.keys(groups);
      if(!ids.length)hist.append(h('div',{class:'small'},'No calculations yet. Start a new one.'));
      ids.sort((a,b)=>((proj(a)||{}).name||'~').localeCompare((proj(b)||{}).name||'~')).forEach(pid=>{
        hist.append(h('div',{class:'hproj'},proj(pid)?proj(pid).name:'(no project selected)'));
        groups[pid].slice().sort((a,b)=>b.created.localeCompare(a.created)).forEach(c=>{
          const k=scalerCalc(c),n=c.runs.filter(r=>sNum(r.aep)>0).length;
          hist.append(h('div',{class:'hitem'+(c.id===scSel?' on':''),onclick:()=>{scSel=c.id;draw()}},
            h('div',{class:'hl'},h('b',c.created),h('span',n+(n===1?' run':' runs'))),
            h('div',{class:'hr'},(()=>{const u=c.runs.find(r=>r.id===c.useRun);return u&&sNum(u.s)>0?h('span',{class:'chip scl'},'✓ '+String(u.s).trim()):''})(),k.winner?h('span',{class:'chip ok'},'converged'):h('span',{class:'chip'},'in progress'),
              h('button',{class:'ico del',title:'Delete',onclick:e=>{e.stopPropagation();if(confirm('Delete this calculation?')){state.scalers=state.scalers.filter(x=>x!==c);if(scSel===c.id)scSel=null;scSave();draw()}}},'✕'))))});
      });
    };
    drawHist();
    const c=state.scalers.find(x=>x.id===scSel);
    if(!c){main.append(h('div',{class:'empty'},'Pick a calculation from the history, or start a new one.'));return}
    const psel=h('select',{onchange:e=>{c.project=e.target.value;scSave();drawHist()}},h('option',{value:''},'Select project…'),
      ...state.projects.map(p=>h('option',{value:p.id,selected:p.id===c.project},p.name)));
    const inp=(key,ph)=>h('input',{value:c[key]||'',placeholder:ph||'',inputMode:'decimal',oninput:e=>{c[key]=e.target.value;scSave();derive()}});
    main.append(h('div',{class:'sclform'},
      h('label',h('span','Project'),psel),
      h('label',h('span','GROSS (MCP) [MWh/y]'),inp('ref')),
      h('label',h('span','Hub height [m]'),inp('hub','e.g. 125')),
      h('label',h('span','Mean wind speed MCP [m/s] (optional)'),inp('refWs')),
      h('label',h('span','Sensitivity exponent'),inp('alpha')),
      h('label',h('span','Target |diff| [%]'),inp('tol'))));
    const tb=h('table',{class:'sclt'}),tbody=h('tbody');
    tb.append(h('thead',h('tr',...['#','Scaler','GROSS ERA5 [MWh/y]','Mean wind speed ERA5 [m/s] (optional)','Diff to MCP','Wind speed Δ','',''].map(x=>h('th',x)))),tbody);
    const cells=[];
    c.runs.forEach((r,i)=>{
      const dcell=h('td',{class:'dcell'}),wcell=h('td',{class:'wcell'}),tr_=h('tr');
      const f=(key,ph)=>h('td',h('input',{value:r[key]||'',placeholder:ph||'',inputMode:'decimal',oninput:e=>{r[key]=e.target.value;scSave();derive()}}));
      const on=c.useRun===r.id;
      tr_.append(h('td',{class:'n'},String(i+1)),f('s'),f('aep','from windPRO'),f('ws'),dcell,wcell,
        h('td',h('button',{class:'btn sm useb'+(on?' on':''),title:'Show this scaler on the project card',onclick:()=>{if(on){c.useRun=''}else{c.useRun=r.id;c.useAt=new Date().toISOString()}scSave();draw()}},on?'✓ Use':'Use')),
        h('td',c.runs.length>1?h('button',{class:'ico del',title:'Remove this run',onclick:()=>{if(c.useRun===r.id)c.useRun='';c.runs.splice(i,1);scSave();draw()}},'✕'):''));
      tbody.append(tr_);cells.push({tr:tr_,dcell,wcell});
    });
    const add=h('button',{class:'btn soft sm',onclick:()=>{c.runs.push({id:uid(),s:'',aep:'',ws:''});scSave();draw()}},'+ Add run');
    const out=h('div',{class:'sclout'});
    main.append(h('h3','Runs in windPRO'),tb,h('div',{class:'sclact'},add),out);
    function derive(){
      const k=scalerCalc(c);
      k.rows.forEach((x,i)=>{const ce=cells[i];if(!ce)return;
        ce.dcell.textContent=isFinite(x.d)?sSci(x.d*100)+' %':'–';
        ce.wcell.textContent=isFinite(x.dw)?(x.dw>=0?'+':'−')+Math.abs(x.dw).toFixed(3)+' m/s':'–';
        ce.wcell.classList.toggle('warn',isFinite(x.dw)&&Math.abs(x.dw)>0.05);
        ce.tr.classList.toggle('win',!!k.winner&&k.winner.r===x.r);
        ce.tr.classList.toggle('inTol',isFinite(x.d)&&Math.abs(x.d)<=k.tol&&!(k.winner&&k.winner.r===x.r));
      });
      out.innerHTML='';
      if(!(k.ref>0)||!k.best){out.append(h('div',{class:'hint'},'Enter the MCP GROSS and the GROSS of your first run to get a first guess.'));drawHist();return}
      if(k.winner){
        out.append(h('div',{class:'banner ok'},h('b','Target reached'),h('span','best scaler'),h('b',sFix(k.winner.s,6)),h('span','difference'),h('b',sSci(k.winner.d*100)+' %')));
      }
      const card=(title,val,hint)=>h('div',{class:'mcard'},h('div',{class:'mt'},title),
        val==null?h('div',{class:'mn small'},'Needs two runs with different scalers.'):h('div',{class:'mn'},sFix(val,4)),
        val==null?'':(c.runs.some(r=>Math.abs(sNum(r.s)-Number(sFix(val,4)))<1e-9)?h('div',{class:'small'},'Already tested'):h('button',{class:'btn sm',onclick:()=>{const used=c.runs.some(r=>!String(r.aep||'').trim()&&!String(r.s||'').trim());
          if(used){const r=c.runs.find(r=>!String(r.aep||'').trim()&&!String(r.s||'').trim());r.s=sFix(val,4)}else c.runs.push({id:uid(),s:sFix(val,4),aep:'',ws:''});scSave();draw()}},'Try this scaler')),
        hint?h('div',{class:'small'},hint):'');
      out.append(h('h3',k.winner?'Next scaler to try (optional)':'Next scaler to try'),
        h('div',{class:'mcards'+(k.winner?' dim':'')},
          card('Method A · sensitivity',k.A,'α = '+sFix(k.alpha,3)),
          card('Method B · secant',k.B,'')));
      if(k.B!=null)out.append(h('div',{class:'small'},'Methods differ by',h('b',' '+sFix(Math.abs(k.A-k.B),4))));
      if(k.alphaEst!=null)out.append(h('div',{class:'small'},'α estimated from your two closest runs:',h('b',' '+sFix(k.alphaEst,3)),' ',
        h('button',{class:'btn soft sm',onclick:()=>{c.alpha=sFix(k.alphaEst,3);scSave();draw()}},'Use')));
      const w=k.best;
      if(isFinite(w.w)&&isFinite(k.refWs)){
        const bad=Math.abs(w.dw)>0.05;
        out.append(h('div',{class:'banner'+(bad?' warn':'')},h('b','Wind speed check'),h('span','ERA5 '+sFix(w.w,3)+' m/s · MCP '+sFix(k.refWs,3)+' m/s · Δ '+(w.dw>=0?'+':'−')+Math.abs(w.dw).toFixed(3)+' m/s'),
          bad?h('span','Wind speed differs by more than 0.05 m/s'):''));
      }
      drawHist();
    }
    derive();
  };
  draw();
}
