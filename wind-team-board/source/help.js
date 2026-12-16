/* ============ manual + walk-through ============ */
const APP_VERSION='5.0';
const MANUAL=[
['Keep your own copy (read this first)',`<p><b>The app must live on your own computer, never on the H: drive.</b></p>
<table class="mt"><tr><th></th><th>H: drive (master copy)</th><th>Your computer (your own copy)</th></tr>
<tr><td>What it is</td><td>The package everybody installs from. It is replaced whenever a new version is published.</td><td>The app you actually work in, installed by <b>Install or update.bat</b>.</td></tr>
<tr><td>What you do there</td><td>Only copy it. Do not open the app from there and do not save into it.</td><td>Everything: create projects, sections and tables, add countries, choose a theme, adapt the app to your work.</td></tr>
<tr><td>What happens to it</td><td>Overwritten by each new version. Anything you changed there is lost, or it overwrites the main file for the whole team.</td><td>Stays yours. A new version only replaces the app files and never touches your data.</td></tr></table>
<p>Everything you create is saved in your <b>data folder</b> as .json files (Settings › Data & backups › Open my data folder). Those files are plain text, so you can keep them, move them to another computer, or load them into a newer version: Settings › Data & backups › <b>Restore backup</b>, or Settings › Countries › <b>Import a country file</b>.</p>
<p>The app warns you when it is started from the H: drive. If you see that warning, close the app and run <b>Install or update.bat</b> to put your own copy on your computer.</p>`],
['Overview',`<p>The Wind Park Projects app runs on your own computer (never from the H: drive: see “Keep your own copy”). Your projects and your Planning are stored locally. Only two things are shared with the team, both on the H: drive: the <b>Teamboard</b> file and the <b>Customer service</b> file. Nobody can see your Planning unless you create a handover file.</p>
<p>The app costs no credits and uses no AI. Only the weekly Claude sync task of the Teamboard (run from one account) uses credits.</p>`],
['Where everything is stored',`<table class="mt"><tr><th>What</th><th>Where</th><th>Who sees it</th><th>When it changes</th></tr>
<tr><td>Your projects, scalers, hand-overs</td><td><code>data\\countries\\XX.json</code> (one file per country) in your app folder</td><td>Only you</td><td>Every edit, saved automatically</td></tr>
<tr><td>Planning (hours, tasks)</td><td><code>data\\planning.json</code></td><td>Only you</td><td>Every edit</td></tr>
<tr><td>Profile and settings</td><td><code>data\\profile.json</code></td><td>Only you</td><td>When you change Settings</td></tr>
<tr><td>Automatic backups</td><td><code>data\\backups\\</code></td><td>Only you</td><td>Daily (last 14 days), before updates, before a country is replaced or removed</td></tr>
<tr><td>Teamboard</td><td><code>H:\\EWE SLR NAS\\Wind studies\\04 Other\\Tools\\wind-team-board\\team-board-data.json</code></td><td>The whole team</td><td>When someone edits the Teamboard tab or presses Submit</td></tr>
<tr><td>Customer service</td><td><code>…\\wind-team-board\\WCC app\\customer-service\\customer-service.json</code> and its <code>attachments</code> folder</td><td>Everyone with the app</td><td>When someone writes or replies</td></tr>
<tr><td>This manual, install package, source</td><td><code>…\\wind-team-board\\WCC app\\</code></td><td>Everyone</td><td>When a new version is published</td></tr></table>
<p>The app files (<code>app.html</code>, <code>WindParkProjects.pyw</code>) are separate from your <code>data</code> folder. Updating the app never touches <code>data</code>.</p>`],
['Countries',`<p>The country dropdown in the header switches between your countries. Each country has its own projects, scalers and hand-overs. In Settings › Countries you can export a country as a .json file, remove one (it goes to a backup first), or add one through a .json file. If the country already exists you choose: add only new projects, replace everything, or cancel.</p>`],
['Planning and the Teamboard',`<p>Log hours in Planning. For each entry you can fill the Teamboard fields (task, status, PM, due date, priority, period, comment). <b>Submit to Teamboard</b> sends them. The project menu lists your Home parks first, then <b>any other project of the Teamboard</b> (so you can log work that is not a wind park of Home; choosing one never adds it to Home, that stays manual), and “+ New Teamboard project…” at the end; entries already sent are not repeated, and a changed entry is updated, not duplicated. If the H: drive or VPN is not available, nothing is lost: the header shows a <b>pending</b> counter, and with “send automatically” on in Settings › Shared files they go out as soon as the file is reachable.</p>
<p>The <b>Teamboard tab</b> is the shared board inside the app. “Meeting mode” makes it read-only, so nothing is changed by accident. Refresh reloads it from the shared file at no cost. “+ New Teamboard project” adds a project that exists only on the board (id starting with <code>new-</code>); a project with the same name is reused, never duplicated.</p>`],
['Ids, names and merging',`<p>Every board project has an id. The weekly SharePoint sync can change ids. The app then re-finds your linked projects <b>by name</b> and updates the link by itself. Hours merge by id: the newest change wins per entry; deletions are remembered so they do not come back. Two people editing different projects at the same time never overwrite each other.</p>`],
['Customer service',`<p>Write a request (a question, a problem, an idea), attach images (button or Ctrl+V), and everyone sees it. Status: <b>New</b>, <b>Processing</b>, <b>Solved</b>. Replies appear for everybody within seconds without pressing anything. Only the person who wrote a request can delete it.</p>`],
['The Apps tab and windPRO AEP series',`<p>The <b>Apps</b> tab (after Teamboard) holds small tools: <b>Scaler</b>, <b>Handovers</b> and <b>windPRO AEP series</b>. Click Open on a card to use it.</p>
<p><b>windPRO AEP series</b> is a separate program with its own installer. The master copy (the Setup.exe files, one per version) stays on H:; you install it on your own computer. <b>Not installed yet:</b> press <b>Install</b>; the installer opens, you choose where to put it, and the card then shows <b>Open</b>. <b>Already installed:</b> the card finds it by itself (otherwise give its folder under ⚙ Folders). <b>New versions:</b> when a newer Setup.exe appears on H:, the card and the Apps tab show “New version … available” and an <b>Update</b> button. It never updates by itself, and your settings are kept. The <b>master folder</b> is on H: (where new versions are added); your <b>installation folder</b> is local, on your own computer, like the app itself. The master folder is set once under Settings › Shared files (or ⚙ Folders on the card); the app only ever reads it.</p>`],
['Apps › Handovers',`<p><b>How to do a handover.</b> 1) In Planning, tick “Hand-over task” on every entry that must be handed over (add a due date and a note). 2) Apps › Handovers › Prepare: choose the countries, then the projects, check or edit the tasks, and press “Create handover files”. You get one file per country. 3) Send the file(s) to the colleague.</p>
<p><b>Receiving.</b> Apps › Handovers › Receive › open the file. <b>Adopt</b> puts the tasks into your own Planning; <b>Mirror</b> keeps them as a list you can tick off (a newer file from the same person replaces it). Only hand-over tasks travel: never your hours or future planning.</p>`],
['Moving from the old Romania app',`<p>If you used the earlier single-country app, open the WCC app for the first time and, in the first wizard screen, press <b>“I used the old app: import my data”</b>. Choose the <code>projects.json</code> file from your old app folder. Your projects, scalers and all Planning hours (including the ones already submitted) come across. The old file is only read, never changed or deleted. You can also do this later in Settings › Data & backups › Restore backup.</p>`],
['Themes',`<p>Settings › Themes: choose one of 8 light and 8 dark colour themes. The ☾ Dark / ☀ Light button in the header switches sides; each side remembers the theme you picked.</p>`],
['New versions',`<p>When a new version is published in <code>…\\wind-team-board\\WCC app\\</code>, close the app, run <b>Install or update.bat</b> from there and choose <b>Update</b>. Your data is kept, a backup is made, and the data format is upgraded automatically. After an update, restart the app from its shortcut (close it, wait about 20 seconds, start it again).</p>`],
['SharePoint sync',`<p>The Teamboard is synchronised with the SharePoint list “Wind Project” by a weekly Claude task. If you change a project on SharePoint, the change reaches the board at the next run. Your app is not affected by the sync except for the id changes described above.</p>`],
['Offline, VPN and the H: drive',`<p>Without H: or VPN the app still works for projects, scalers and Planning. Teamboard, Customer service and handover files need the H: drive. Hours wait in the pending counter. The H: drive must have the same letter on every computer.</p>`],
['Backups and restoring',`<p>Settings › Data & backups: save a full backup file, restore one, or open your data folder. Daily backups are in <code>data\\backups</code>. To restore a removed country, add it again through its .json file.</p>`],
['Troubleshooting',`<table class="mt"><tr><th>Problem</th><th>What to do</th></tr>
<tr><td>“Teamboard: file not found”</td><td>Check that H: is connected (VPN), then Settings › Shared files › Save and test.</td></tr>
<tr><td>The window does not open</td><td>Close all Edge windows of the app, wait 20 seconds, start the shortcut again.</td></tr>
<tr><td>Hours show “pending” forever</td><td>The project is not linked: Settings › Shared files › Teamboard project links.</td></tr>
<tr><td>My data looks empty</td><td>Check the country dropdown; then restore the newest file from <code>data\\backups</code>.</td></tr>
<tr><td>Customer service empty or error</td><td>Settings › Shared files › Create customer service file (first time only).</td></tr></table>`]
];
function manualModal(){
  const nav=h('div',{class:'setnav'}),body=h('div',{class:'manbody'});
  const show=i=>{nav.innerHTML='';MANUAL.forEach((s,k)=>nav.append(h('button',{class:'snav'+(k===i?' on':''),onclick:()=>show(k)},s[0])));
    body.innerHTML='<h2>'+s0(i)+'</h2>'+MANUAL[i][1]};
  const s0=i=>MANUAL[i][0];
  const m=modal('Manual',h('div',{class:'setwrap'},nav,body),[h('button',{class:'btn',onclick:closeModal},'Close')]);m.classList.add('wide');show(0);
}
/* ---------- animated walk-through: really visits every tab and the Settings ---------- */
const byText=(sel,txt)=>[...document.querySelectorAll(sel)].find(e=>e.textContent.trim().toLowerCase().startsWith(txt.toLowerCase()));
const tourSettingsTab=(txt)=>{const b=byText('.snav',txt);if(b)b.click()};
function tourSteps(){
  const home=()=>{closeModal();goView('home')};
  return [
  {t:'Welcome',x:'This tour opens every part of the app for you. Use Next and Back, or the arrow keys. Skip closes it at any time.',go:home,sel:()=>null},
  {t:'Your own copy',x:'This app lives on YOUR computer, not on the H: drive. The H: copy is only the master that everyone installs from and that is replaced with every new version. Here you can create projects, sections, tables and countries and change the themes. All of it is saved as .json files in your data folder, and you can load them again into a newer version.',go:home,sel:()=>null},
  {t:'Country and user',x:'Your country list and your user code are here, next to the title. Pick another country to see its projects. “+ Add country…” and “− Remove a country…” are at the bottom of the list.',go:home,sel:()=>document.querySelector('.brand small')},
  {t:'Home: your wind parks',x:'Each card is a wind park of the current country. Click a card to open it. The turbine shows how complete its tables are.',go:home,sel:()=>document.querySelector('.grid')},
  {t:'Add a project',x:'“+ New project” creates a park from the Teamboard list (it is linked automatically) or from scratch.',go:home,sel:()=>document.querySelector('.pcard.new')||document.querySelector('.grid')},
  {t:'Inside a project',x:'Sections on the left, tables on the right. Use “+ Section” for your own sections, “+ Add table” for blank tables or templates, and 📑 to save a table as a template.',
    go:()=>{closeModal();const p=state.projects[0];if(p){view={mode:'project',id:p.id};if(!openTabs.includes(p.id))openTabs.push(p.id);render()}else goView('home')},sel:()=>document.querySelector('.tree')||document.querySelector('.grid')},
  {t:'Planning',x:'Log your hours here, fill the Teamboard fields and tick “Hand-over task” where needed. “Submit to Teamboard” sends everything. Hours wait safely when the H: drive is not available. For work that is not a wind park on Home, pick any other project from the Teamboard list at the bottom of the project menu.',
    go:()=>{closeModal();goView('planning')},sel:()=>byText('button','Submit')||document.querySelector('#app main')},
  {t:'Teamboard',x:'The shared team board, inside the app. “Meeting mode” makes it read-only. “↻ Refresh” reloads it for free. “+ New Teamboard project” adds a project that exists only on the board.',
    go:()=>{closeModal();goView('teamboard')},sel:()=>document.querySelector('.tbframe')},
  {t:'Customer service',x:'Ask a question or report a problem. Everyone with the app sees the list and it updates by itself. Statuses: New, Processing, Solved. Paste screenshots with Ctrl+V.',
    go:()=>{closeModal();goView('cs')},sel:()=>document.querySelector('#csroot')},
  {t:'Apps',x:'The Apps tab has the small tools. Scaler calibrates the scaling factor. Handovers is how you pass tasks to a colleague: one file per country, only the tasks you ticked. Click Open on a card to use it.',
    go:()=>{closeModal();goView('apps')},sel:()=>document.querySelector('.appgrid')},
  {t:'Apps › windPRO AEP series',x:'A separate program with its own installer. The MASTER folder is on the H: drive: it holds the Setup.exe files and new versions are added there. YOUR INSTALLATION is local, on your own computer, in the folder you choose in the installer. Install puts it there; Open starts it; when a newer Setup.exe appears on H: the card offers Update (it never updates by itself). The master folder is set under ⚙ Folders; your installation is found automatically.',
    go:()=>{closeModal();goView('apps')},sel:()=>{const e=document.querySelector('.aepbody');return e&&e.closest('.appcard')}},
  {t:'Settings',x:'The gear opens Settings. We will look at each page now.',
    go:()=>{const f=document.getElementById('appsfab');if(f)f.classList.remove('open');if(!document.querySelector('.setwrap'))settingsModal('profile')},sel:()=>document.querySelector('.gear')},
  {t:'Settings › Profile',x:'Choose who you are, whether the header shows your short code or full name, and the language.',click:'Profile',go:()=>{if(!document.querySelector('.setwrap'))settingsModal('profile');tourSettingsTab('Profile')},sel:()=>document.querySelector('.setbody')},
  {t:'Settings › Countries',x:'Add, export, remove a country, or add one from a .json file that a colleague sent you.',go:()=>{if(!document.querySelector('.setwrap'))settingsModal('countries');tourSettingsTab('Countries')},sel:()=>document.querySelector('.setbody')},
  {t:'Settings › Shared files',x:'The Teamboard and Customer service files on the H: drive, “send automatically”, the project links, and the windPRO AEP series master folder (H:, where new versions are added) with your own local installation folder.',go:()=>{if(!document.querySelector('.setwrap'))settingsModal('files');tourSettingsTab('Shared files')},sel:()=>document.querySelector('.setbody')},
  {t:'Settings › Themes',x:'Eight light and eight dark colour themes. Click one and the whole app changes.',go:()=>{if(!document.querySelector('.setwrap'))settingsModal('look');tourSettingsTab('Themes')},sel:()=>document.querySelector('.setbody')},
  {t:'Settings › Data & backups',x:'Save or restore a full backup, or open your data folder. A daily backup is kept automatically.',go:()=>{if(!document.querySelector('.setwrap'))settingsModal('data');tourSettingsTab('Data')},sel:()=>document.querySelector('.setbody')},
  {t:'Settings › Help',x:'The manual and this tour are always here. That is everything: enjoy the app!',go:()=>{if(!document.querySelector('.setwrap'))settingsModal('help');tourSettingsTab('Help')},sel:()=>document.querySelector('.setbody')}
 ];
}
function walkthrough(force){
  if(!force&&state.profile.tourDone)return;
  if(document.getElementById('tour'))return;
  const steps=tourSteps();let i=0;
  const root=h('div',{id:'tour'});
  const spot=h('div',{class:'tspot'}),cur=h('div',{class:'tcur'}),card=h('div',{class:'tcard'});
  cur.innerHTML='<svg viewBox="0 0 24 24" width="30" height="30"><path d="M5 3l14 8-6 1.8L10 19z" fill="#fff" stroke="#041E42" stroke-width="1.6" stroke-linejoin="round"/></svg><i></i>';
  root.append(h('div',{class:'tblock'}),spot,cur,card);document.body.append(root);
  const end=()=>{state.profile.tourDone=true;save();document.removeEventListener('keydown',key);root.remove();closeModal();const f=document.getElementById('appsfab');if(f)f.classList.remove('open');goView('home')};
  const key=e=>{if(e.key==='ArrowRight')show(i+1);else if(e.key==='ArrowLeft')show(i-1);else if(e.key==='Escape')end()};
  document.addEventListener('keydown',key);
  let cx=innerWidth/2,cy=innerHeight/2;
  const place=el=>{
    let r;
    if(el){el.scrollIntoView({block:'center',behavior:'instant'});r=el.getBoundingClientRect()}
    const pad=8;
    if(!r||!r.width){Object.assign(spot.style,{left:innerWidth/2+'px',top:innerHeight/2+'px',width:'0px',height:'0px',opacity:0});cx=innerWidth/2;cy=innerHeight/2;
      Object.assign(card.style,{left:Math.max(16,innerWidth/2-210)+'px',top:Math.max(16,innerHeight/2-120)+'px'});return}
    Object.assign(spot.style,{opacity:1,left:r.left-pad+'px',top:r.top-pad+'px',width:r.width+2*pad+'px',height:Math.min(r.height,innerHeight-40)+2*pad+'px'});
    cx=r.left+Math.min(r.width,260)/2;cy=r.top+Math.min(r.height,120)/2;
    const ch=card.offsetHeight||190,cw=Math.min(420,innerWidth-32);
    let top=r.bottom+18;if(top+ch>innerHeight-12)top=Math.max(12,r.top-ch-18);
    if(top<12||top+ch>innerHeight-12)top=innerHeight-ch-16;
    let left=Math.min(Math.max(16,r.left),innerWidth-cw-16);
    Object.assign(card.style,{left:left+'px',top:top+'px'});
  };
  const show=n=>{
    if(n<0)return;if(n>=steps.length){end();return}
    i=n;const s=steps[i];
    card.classList.add('swap');
    try{s.go()}catch(e){}
    setTimeout(()=>{
      card.innerHTML='';
      card.append(h('div',{class:'tn'},'Step '+(i+1)+' of '+steps.length),h('h3',s.t),h('p',s.x),
        h('div',{class:'tb'},h('button',{class:'btn soft sm',onclick:end},'Skip'),h('span',{class:'sp'}),
          i>0&&h('button',{class:'btn soft sm',onclick:()=>show(i-1)},'Back'),
          h('button',{class:'btn sm',onclick:()=>show(i+1)},i===steps.length-1?'Finish':'Next')));
      trTree(card);
      const el=s.sel();place(el);
      cur.classList.remove('click');void cur.offsetWidth;
      cur.style.left=cx+'px';cur.style.top=cy+'px';
      setTimeout(()=>cur.classList.add('click'),700);
      card.classList.remove('swap');
      requestAnimationFrame(()=>place(s.sel()));
    },260);
  };
  show(0);
}
