# Wind team board ⇄ SharePoint "Wind Project" list — sync procedure

Used by the scheduled task `wind-board-sync` (and by Claude when Elena says "sync").
Folder: `H:\EWE SLR NAS\Wind studies\04 Other\Tools\wind-team-board`
Data file: `team-board-data.json` (shared, read/written live by the team's boards — never hand-edit, never delete).
SharePoint: site `https://eurowind.sharepoint.com/sites/Wind`, list title **"Wind Project"**, REST name `getbytitle('Projects data')`.
Column in the list for board comments: `TeamBoardComments` (multi-line, plain text). The copy list "Team board - Projects (source)" is obsolete; ignore it.

## Data file structure
```
{ "hours":   { "<pid>": [ {id, person, date "YYYY-MM-DD", h, note} ] },
  "comments":{ "<pid>": [ {id, person, ts (ms), text} ] },
  "custom":  [ {id "new-xxxx", name, country, person, status, type, last, mod} ],   // projects added on the board only
  "deleted": { "<id>": ts },                                                        // tombstones (projects, hours, comments)
  "meta":    { "<pid>": {person, ws, prio, due, tasks[], mod} },                    // board workflow fields
  "projects":[ [Id, Title, Country, Status, Person, LastVersion "YYYY-MM-DD", Type], ... ],   // project list from SharePoint
  "projectsDate": "YYYY-MM-DDTHH:MM" }
```
`<pid>` is the SharePoint item ID as a string, or a `new-…` id for board-only projects.
Person short names used on the board: "Elena Ilie" = "Elena Florentina Ilie", "Razvan Mihailescu" = "Razvan Alexandru Mihailescu"; all other names identical.

## Steps

1. **Read** `team-board-data.json` with the Read tool. Save a copy to the outputs folder (Write) so bash/python can work on it.

2. **Browser** (Claude's built-in browser, already signed in): open `https://eurowind.sharepoint.com/sites/Wind`, wait 4 s, then run the script below with `javascript_tool`. Fill `CUSTOM` (array from data.custom whose id is NOT in data.deleted; add `person` = data.meta[id].person || custom.person), `COMMENTS` (data.comments for every pid that has entries, excluding deleted comment ids) and `HOURS_TOTAL` (sum of h per pid). The script:
   - creates list items for board-only projects whose name does not already exist in the list (Title, field_0 country, field_2 'ON', field_3 type, field_5 last version, byId = responsible person's user id), and maps board-only projects whose name exists to the existing item (single match);
   - writes the full comments text per project into `TeamBoardComments` (format per comment: `Person · dd/mm/yyyy, hh:mm` newline text, comments separated by a blank line);
   - returns `{map: {"new-…": listId}, created: [...], mappedExisting: [...], rows: <all list rows in the data-file format>}`. The rows part is large: the result is saved to a tool-results file; parse it with python from that file.

```js
window.sp = async function(url, method='GET', body=null, extra={}) {
  if (!window.__digest || Date.now() > window.__digestExp) {
    const d = await (await fetch("/sites/Wind/_api/contextinfo", {method:"POST", headers:{Accept:"application/json;odata=verbose"}})).json();
    window.__digest = d.d.GetContextWebInformation.FormDigestValue; window.__digestExp = Date.now() + 20*60*1000; }
  const headers = {Accept:"application/json;odata=verbose", "Content-Type":"application/json;odata=verbose", "X-RequestDigest": window.__digest, ...extra};
  const r = await fetch("/sites/Wind/_api/web" + url, {method, headers, body: body ? JSON.stringify(body) : null});
  const t = await r.text(); if (!r.ok) throw new Error(r.status + " " + url + " :: " + t.slice(0, 300)); return t ? JSON.parse(t) : null; };
const CUSTOM = [];            // [{id, name, country, person, type, last}]
const COMMENTS = {};          // {pid: [{person, ts, text}]}
const L="/lists/getbytitle('Projects data')"; const h={Accept:"application/json;odata=nometadata"};
const get=async u=>{let all=[];while(u){const j=await (await fetch(u,{headers:h})).json();all=all.concat(j.value);u=j["odata.nextLink"]||null;}return all;};
const full={"Elena Ilie":"Elena Florentina Ilie","Razvan Mihailescu":"Razvan Alexandru Mihailescu"};
const short={"Razvan Alexandru Mihailescu":"Razvan Mihailescu","Elena Florentina Ilie":"Elena Ilie"};
let items=await get(`/sites/Wind/_api/web${L}/items?$select=Id,Title,field_0,field_2,field_3,field_5,byId,by/Title&$expand=by&$top=5000`);
const users={}; items.forEach(i=>{ if(i.by) users[i.by.Title]=i.byId; });
const byName={}; items.forEach(i=>{ const k=(i.Title||'').trim().toLowerCase(); (byName[k]=byName[k]||[]).push(i.Id); });
const entity=(await sp(`${L}?$select=ListItemEntityTypeFullName`)).d.ListItemEntityTypeFullName;
const out={map:{},created:[],mappedExisting:[],errors:[]};
for (const c of CUSTOM) {
  const k=(c.name||'').trim().toLowerCase(); if(!k) continue;
  if (byName[k] && byName[k].length===1) { out.map[c.id]=byName[k][0]; out.mappedExisting.push(c.name); continue; }
  if (byName[k] && byName[k].length>1) { out.errors.push('ambiguous name: '+c.name); continue; }
  const person=full[c.person]||c.person;
  const body={__metadata:{type:entity},Title:c.name,field_0:c.country||'',field_2:'ON',field_3:c.type||'Greenfield',field_5:c.last?c.last+'T00:00:00Z':null};
  if(users[person]) body.byId=users[person];
  try { const r=await sp(`${L}/items`,'POST',body); out.map[c.id]=r.d.Id; out.created.push(c.name); } catch(e) { out.errors.push(c.name+': '+String(e).slice(0,120)); }
}
for (const [pid, arr] of Object.entries(COMMENTS)) {
  const id = pid.startsWith('new-') ? out.map[pid] : Number(pid); if (!id || !arr.length) continue;
  const text = arr.slice().sort((a,b)=>a.ts-b.ts).map(c=>`${c.person} · ${new Date(c.ts).toLocaleString('en-GB',{dateStyle:'short',timeStyle:'short'})}\n${c.text}`).join('\n\n');
  try { await sp(`${L}/items(${id})`,'POST',{__metadata:{type:entity},TeamBoardComments:text},{"X-HTTP-Method":"MERGE","IF-MATCH":"*"}); } catch(e) { out.errors.push('comment '+pid+': '+String(e).slice(0,120)); }
}
items=await get(`/sites/Wind/_api/web${L}/items?$select=Id,Title,field_0,field_2,field_3,field_5,by/Title&$expand=by&$top=5000`);
out.rows=items.map(i=>[i.Id,i.Title||"(untitled)",i.field_0==='usa'?'USA':(i.field_0||""),i.field_2||"",i.by?(short[i.by.Title]||i.by.Title):"",(i.field_5||"").slice(0,10),i.field_3||""]);
JSON.stringify(out)
```

3. **Migrate the data file** (python on the copy): for every `new-id → listId` in `map`: move `hours[new-id]`, `comments[new-id]`, `meta[new-id]` to key `String(listId)` (union by entry id; meta: merge, set `mod` = now ms), remove the custom entry, add `deleted[new-id] = now`. Then set `projects = rows` and `projectsDate = <now, "YYYY-MM-DDTHH:MM">`. Keep everything else untouched.

4. **Re-read** `team-board-data.json` from H: and compare with the copy from step 1. If someone changed it meanwhile, re-apply the migration on the newest content (re-read, redo step 3) rather than overwriting their changes. Then **Write** the migrated JSON (compact, UTF-8) to `H:\…\wind-team-board\team-board-data.json`.

5. Report in one short paragraph: projects new in the list, board projects created in the list, board projects mapped to existing list items (name clash), comments synced, errors. If the H: folder is not accessible, say so and stop; do not write anywhere else.
