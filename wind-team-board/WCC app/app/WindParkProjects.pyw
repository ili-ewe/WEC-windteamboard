"""Wind Park Projects - standalone window launcher (Python standard library only).

Serves app.html on localhost, keeps your data in the "data" folder next to this file
(profile.json, planning.json, countries/XX.json), opens project folders in Windows Explorer,
reads and writes the two shared files (Teamboard, Customer support) and closes itself when the window is closed.
"""
import json, os, sys, threading, time, subprocess, webbrowser, shutil
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs
import base64, re

HERE = os.path.dirname(os.path.abspath(__file__))
LEGACY = os.path.join(HERE, "projects.json")      # older versions kept everything here (never deleted, copied once)
DATA_DIR = os.path.join(HERE, "data")
PROFILE = os.path.join(DATA_DIR, "profile.json")
PLANNING = os.path.join(DATA_DIR, "planning.json")
COUNTRIES = os.path.join(DATA_DIR, "countries")
DATA = PROFILE  # kept so the shared-file checks below refuse this app's own files
PORT = 8765
try:  # a test install can use another port (port.txt) so it can run next to the real app
    with open(os.path.join(HERE, "port.txt"), encoding="utf-8") as _f:
        PORT = int(_f.read().strip())
except Exception:
    pass
last_ping = [time.time()]
seen_ping = [False]
bye_at = [0.0]


def read(path):
    with open(path, encoding="utf-8") as f:
        return f.read()


BACKUPS = os.path.join(DATA_DIR, "backups")
backed_up = [False]
save_lock = threading.Lock()


def write_atomic(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if os.path.exists(path):  # keep one previous version next to it
        try:
            shutil.copy2(path, path + ".bak")
        except OSError:
            pass
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        f.write(text)
    os.replace(tmp, path)


def daily_backup():
    """One dated copy of every data file per day (last 14 days kept), made before the first save of the day."""
    try:
        if not os.path.isdir(DATA_DIR):
            return
        dst = os.path.join(BACKUPS, time.strftime("%Y-%m-%d"))
        if os.path.exists(dst):
            return
        os.makedirs(dst, exist_ok=True)
        for src in [PROFILE, PLANNING] + [os.path.join(COUNTRIES, f) for f in (os.listdir(COUNTRIES) if os.path.isdir(COUNTRIES) else [])]:
            if os.path.isfile(src) and src.endswith(".json"):
                shutil.copy2(src, os.path.join(dst, os.path.basename(src)))
        days = sorted(d for d in os.listdir(BACKUPS) if len(d) == 10 and d[4] == "-" and os.path.isdir(os.path.join(BACKUPS, d)))
        for d in days[:-14]:
            shutil.rmtree(os.path.join(BACKUPS, d), ignore_errors=True)
    except Exception:
        pass


full_done = [""]


def _full_backup_locked():
    """Once a day, from 14:00 on: ONE file with everything (same format as "Save a full backup"), inside that day's backup folder."""
    try:
        today = time.strftime("%Y-%m-%d")
        if full_done[0] == today or time.localtime().tm_hour < 14 or not os.path.exists(PROFILE):
            return
        if not backed_up[0]:
            backed_up[0] = True
            daily_backup()
        fn = os.path.join(BACKUPS, today, "wcc-full-backup_%s_1400.json" % today)
        if not os.path.exists(fn):
            st = load_state()
            if st:
                os.makedirs(os.path.dirname(fn), exist_ok=True)
                write_atomic(fn, json.dumps(st, ensure_ascii=False))
        full_done[0] = today
    except Exception:
        pass


def full_backup():
    with save_lock:
        _full_backup_locked()


def bring_to_front(path):
    """Windows lets a background process open a folder, but the window can stay behind. Pull it to the front."""
    try:
        import ctypes
        from ctypes import wintypes as wt
        hint = os.path.basename(path.rstrip("\\/")).lower()
        if not hint:
            return
        user32 = ctypes.windll.user32
        found = []
        Enum = ctypes.WINFUNCTYPE(ctypes.c_bool, wt.HWND, wt.LPARAM)

        def cb(hwnd, _):
            if user32.IsWindowVisible(hwnd):
                cls = ctypes.create_unicode_buffer(64)
                user32.GetClassNameW(hwnd, cls, 64)
                if cls.value == "CabinetWClass":
                    ttl = ctypes.create_unicode_buffer(512)
                    user32.GetWindowTextW(hwnd, ttl, 512)
                    if hint in ttl.value.lower():
                        found.append(hwnd)
            return True

        for _ in range(15):
            found.clear()
            user32.EnumWindows(Enum(cb), 0)
            if found:
                break
            time.sleep(0.2)
        if found:
            hwnd = found[0]
            user32.ShowWindow(hwnd, 9)
            user32.keybd_event(0x12, 0, 0, 0)  # tap Alt so Windows allows the focus change
            user32.keybd_event(0x12, 0, 2, 0)
            user32.SetForegroundWindow(hwnd)
    except Exception:
        pass


def load_json(path, default=None):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return default


def save_state(st):
    """Split what the app sends into: profile.json, planning.json (private) and one file per country."""
    with save_lock:
        if not backed_up[0]:
            backed_up[0] = True
            daily_backup()
        prof = {"v": st.get("v", 5), "profile": st.get("profile") or {}, "board": st.get("board") or {}}
        write_atomic(PROFILE, json.dumps(prof, ensure_ascii=False))
        write_atomic(PLANNING, json.dumps(st.get("planning") or {"entries": []}, ensure_ascii=False))
        keep = set()
        for code, c in (st.get("countries") or {}).items():
            code = "".join(ch for ch in str(code) if ch.isalnum() or ch in "-_")[:12]
            if not code:
                continue
            keep.add(code + ".json")
            body = {"format": "wcc-country", "code": code}
            body.update({k: v for k, v in c.items() if k not in ("format", "code")})
            write_atomic(os.path.join(COUNTRIES, code + ".json"), json.dumps(body, ensure_ascii=False))
        if os.path.isdir(COUNTRIES):  # a country the user deleted: move its file into backups, never lose it
            for f in os.listdir(COUNTRIES):
                if f.endswith(".json") and f not in keep:
                    dst = os.path.join(BACKUPS, "deleted-countries")
                    os.makedirs(dst, exist_ok=True)
                    try:
                        os.replace(os.path.join(COUNTRIES, f), os.path.join(dst, time.strftime("%Y%m%d-%H%M%S-") + f))
                    except OSError:
                        pass
        _full_backup_locked()


def load_state():
    if os.path.exists(PROFILE):
        st = load_json(PROFILE, {}) or {}
        st["planning"] = load_json(PLANNING, {"entries": []})
        st["countries"] = {}
        if os.path.isdir(COUNTRIES):
            for f in sorted(os.listdir(COUNTRIES)):
                if f.endswith(".json"):
                    c = load_json(os.path.join(COUNTRIES, f))
                    if isinstance(c, dict):
                        st["countries"][f[:-5]] = c
        return st
    if os.path.exists(LEGACY):  # first start of the new version: your existing data becomes the Romania country
        old = load_json(LEGACY)
        if isinstance(old, dict) and old.get("projects") is not None:
            os.makedirs(BACKUPS, exist_ok=True)
            try:
                shutil.copy2(LEGACY, os.path.join(BACKUPS, "legacy-projects-%s.json" % time.strftime("%Y%m%d-%H%M%S")))
            except OSError:
                pass
            board = old.get("board") or {}
            st = {"v": 5, "profile": {"done": False, "countries": ["RO"], "current": "RO"}, "board": board,
                  "planning": old.get("planning") or {"entries": []},
                  "countries": {"RO": {"projects": old["projects"], "scalers": old.get("scalers") or [], "handovers": []}}}
            save_state(st)
            return st
    return None


def current_state():
    st = load_state()
    return json.dumps(st, ensure_ascii=False) if st else "null"


# ---------------- shared Teamboard file (read / merge / write, no browser permission needed) ----------------
tb_lock = threading.Lock()


def tb_path(p):
    p = os.path.normpath(str(p or "").strip().strip('"'))
    if not p.lower().endswith(".json"):
        raise ValueError("The Teamboard data file must be a .json file (for example team-board-data.json), not the .html page.")
    if os.path.abspath(p) == os.path.abspath(DATA):
        raise ValueError("That is this app's own data file. Choose the Teamboard data file.")
    if not os.path.isfile(p):
        raise ValueError("File not found. Is the OneDrive / SharePoint folder synced on this computer?")
    return p


def tb_load(p):
    last = None
    for _ in range(4):
        try:
            with open(p, encoding="utf-8") as f:
                d = json.load(f)
            if not isinstance(d, dict) or not ("meta" in d or "hours" in d):
                raise ValueError("This does not look like a Teamboard data file.")
            return d
        except ValueError as e:
            if "Teamboard" in str(e):
                raise
            last = e
        except OSError as e:
            last = e
        time.sleep(0.4)
    raise ValueError("Could not read the file (%s). Try again in a moment." % last)


# ---------------- windPRO AEP series (separate app, started from the Apps tab) ----------------
AEP_KEY = r"Software\Microsoft\Windows\CurrentVersion\Uninstall\{8F3A41D6-5C7E-4B92-9E14-2A6D0F7B3C88}_is1"
AEP_EXE = "windPRO AEP Series.exe"
AEP_SETUP = re.compile(r"^windpro-aep-series-(\d+(?:\.\d+)*)-setup\.exe$", re.I)


def _ver(v):
    try:
        return tuple(int(x) for x in str(v).split("."))
    except Exception:
        return ()


def _clean(p):
    return os.path.normpath((p or "").strip().strip('"')) if (p or "").strip() else ""


def aep_source(src):
    """Newest windPRO-AEP-Series-x.y.z-Setup.exe in the master folder (looks a few levels down). Read only."""
    src = _clean(src)
    if not src:
        return {"set": False}
    if os.path.isfile(src):
        src = os.path.dirname(src)
    if not os.path.isdir(src):
        return {"set": True, "ok": False, "error": "folder not found (is the H: drive connected?)"}
    best = None
    base = src.rstrip("\\/").count(os.sep)
    try:
        for root, dirs, files in os.walk(src):
            if root.count(os.sep) - base >= 4:
                dirs[:] = []
            for f in files:
                m = AEP_SETUP.match(f)
                if m and (best is None or _ver(m.group(1)) > _ver(best[0])):
                    best = (m.group(1), os.path.join(root, f))
    except Exception as e:
        return {"set": True, "ok": False, "error": str(e)}
    if not best:
        return {"set": True, "ok": False, "error": "no windPRO-AEP-Series-…-Setup.exe found in that folder"}
    return {"set": True, "ok": True, "version": best[0], "setup": best[1]}


def _aep_registry():
    """What the AEP installer wrote to Windows (location + version). Test hook: WCC_AEP_REG=<json file>."""
    fake = os.environ.get("WCC_AEP_REG")
    if fake:
        try:
            if os.path.isfile(fake):
                return json.load(open(fake, encoding="utf8"))
        except Exception:
            pass
        return {}
    try:
        import winreg
    except Exception:
        return {}
    for hive in (winreg.HKEY_CURRENT_USER, winreg.HKEY_LOCAL_MACHINE):
        for flag in (0, getattr(winreg, "KEY_WOW64_64KEY", 0), getattr(winreg, "KEY_WOW64_32KEY", 0)):
            try:
                with winreg.OpenKey(hive, AEP_KEY, 0, winreg.KEY_READ | flag) as k:
                    out = {}
                    for name in ("InstallLocation", "DisplayVersion"):
                        try:
                            out[name] = winreg.QueryValueEx(k, name)[0]
                        except Exception:
                            pass
                    if out:
                        return out
            except Exception:
                continue
    return {}


def aep_installed(hint):
    reg = _aep_registry()
    regdir = _clean(reg.get("InstallLocation"))
    cands = []
    h = _clean(hint)
    if h:
        cands.append((h, "chosen"))
    if regdir:
        cands.append((regdir, "windows"))
    cands.append((os.path.join(os.environ.get("LOCALAPPDATA", ""), "Programs", "windPRO AEP Series"), "default"))
    for path, how in cands:
        exe = path if os.path.isfile(path) else os.path.join(path, AEP_EXE)
        if os.path.isfile(exe):
            d = os.path.dirname(exe)
            ver = reg.get("DisplayVersion") if (regdir and os.path.normcase(d) == os.path.normcase(regdir)) else None
            return {"found": True, "exe": exe, "dir": d, "version": ver, "how": how}
    if h:
        return {"found": False, "error": "no “%s” in the chosen folder" % AEP_EXE}
    return {"found": False}


def aep_info(req):
    src = aep_source(req.get("src"))
    ins = aep_installed(req.get("app"))
    newer = bool(src.get("ok") and ins.get("found") and ins.get("version") and _ver(src["version"]) > _ver(ins["version"]))
    return {"ok": True, "source": src, "installed": ins, "newer": newer}


def aep_run(req):
    info = aep_info(req)
    what = req.get("what")
    if what == "open":
        t = info["installed"].get("exe")
        if not t:
            raise RuntimeError("the app is not installed yet")
        cwd = os.path.dirname(t)
    else:  # install or update: the colleague's own setup wizard, straight from the master folder
        t = info["source"].get("setup")
        if not t:
            raise RuntimeError("the source folder is not set or has no Setup.exe")
        cwd = os.path.dirname(t)
    if os.environ.get("WCC_AEP_DRY"):
        return {"ok": True, "started": t}
    if hasattr(os, "startfile"):
        os.startfile(t)
    else:
        subprocess.Popen([t], cwd=cwd)
    return {"ok": True, "started": t}



def tb_info(p):
    p = tb_path(p)
    d = tb_load(p)
    dele = d.get("deleted") or {}
    rows = []
    for r in d.get("projects") or []:
        try:
            rows.append({"id": str(r[0]), "name": r[1], "country": r[2], "status": r[3], "person": r[4], "type": r[6]})
        except Exception:
            pass
    for c in d.get("custom") or []:
        if c.get("id") and c["id"] not in dele:
            rows.append({"id": str(c["id"]), "name": c.get("name", ""), "country": c.get("country", ""), "status": c.get("status", ""), "person": c.get("person", ""), "type": c.get("type", ""), "custom": True})
    rows = [r for r in rows if r["id"] not in dele]
    people = set()
    for m in (d.get("meta") or {}).values():
        if m.get("person"):
            people.add(m["person"])
        for o in m.get("owners") or []:
            people.add(o)
    for arr in (d.get("hours") or {}).values():
        for x in arr:
            if x.get("person"):
                people.add(x["person"])
    return {"ok": True, "projects": rows, "people": sorted(people), "mtime": os.path.getmtime(p), "pms": d.get("pms") or [], "meta": {k: {"ws": v.get("ws"), "tasks": v.get("tasks"), "due": v.get("due"), "prio": v.get("prio"), "pm": v.get("pm"), "start": v.get("start"), "end": v.get("end"), "date": v.get("date")} for k, v in (d.get("meta") or {}).items()}}


def tb_backup(p):
    try:
        os.makedirs(BACKUPS, exist_ok=True)
        dst = os.path.join(BACKUPS, "teamboard-%s.json" % time.strftime("%Y-%m-%d-%H%M%S"))
        shutil.copy2(p, dst)
        files = sorted(f for f in os.listdir(BACKUPS) if f.startswith("teamboard-"))
        for f in files[:-10]:
            os.remove(os.path.join(BACKUPS, f))
    except Exception:
        pass


def tb_submit(req):
    p = tb_path(req.get("path"))
    person = str(req.get("person") or "").strip()
    if not person:
        raise ValueError("Choose your name first (Teamboard connection).")
    items = req.get("items") or []
    with tb_lock:
        for attempt in range(3):
            before = os.path.getmtime(p)
            d = tb_load(p)
            dele = d.setdefault("deleted", {})
            hours = d.setdefault("hours", {})
            meta = d.setdefault("meta", {})
            now = int(time.time() * 1000)
            nh = nm = nc = 0
            skipped = []
            for it in items:
                pid = str(it.get("pid"))
                if pid in dele:
                    skipped.append(pid)
                    continue
                for e in it.get("hours") or []:
                    hid = str(e["id"])
                    if hid in dele:
                        skipped.append(hid)
                        continue
                    rec = {"id": hid, "person": person, "date": e["date"], "h": e["h"], "note": e.get("note", ""), "mod": now}
                    cur = hours.setdefault(pid, [])
                    i = next((k for k, y in enumerate(cur) if y.get("id") == hid), -1)
                    if i < 0:
                        cur.append(rec)
                        nh += 1
                    elif {k: cur[i].get(k) for k in ("date", "h", "note", "person")} != {k: rec[k] for k in ("date", "h", "note", "person")}:
                        cur[i] = rec
                        nh += 1
                c = it.get("comment") or {}
                if c.get("text") and str(c["id"]) not in dele:
                    cur = d.setdefault("comments", {}).setdefault(pid, [])
                    cid = str(c["id"])
                    i = next((k for k, y in enumerate(cur) if y.get("id") == cid), -1)
                    if i < 0:
                        cur.append({"id": cid, "person": person, "ts": now, "text": c["text"]})
                        nc += 1
                    elif cur[i].get("text") != c["text"]:
                        cur[i]["text"] = c["text"]
                        cur[i]["edited"] = now
                        nc += 1
                m = it.get("meta") or {}
                if True:  # always put the project on the board under your name, so the task shows up there
                    cur = meta.setdefault(pid, {})
                    ch = False
                    if not m.get("ws") and cur.get("ws") not in ("planned", "progress", "blocked", "review", "done"):
                        m = dict(m, ws="progress")
                    if m.get("tasks"):
                        t = list(cur.get("tasks") or [])
                        for x in m["tasks"]:
                            if x not in t:
                                t.append(x)
                                ch = True
                        cur["tasks"] = t
                    if m.get("ws") and cur.get("ws") != m["ws"]:
                        cur["ws"] = m["ws"]
                        ch = True
                    for k in ("due", "prio", "pm", "start", "end", "date"):
                        if m.get(k) and cur.get(k) != m[k]:
                            cur[k] = m[k]
                            ch = True
                    if m.get("pm"):
                        pl = d.setdefault("pms", [])
                        if m["pm"] not in pl:
                            pl.append(m["pm"])
                            nm += 0
                    own = list(cur.get("owners") or ([cur["person"]] if cur.get("person") else []))
                    if person not in own:
                        own.append(person)
                        cur["owners"] = own
                        ch = True
                    if not cur.get("person"):
                        cur["person"] = person
                        ch = True
                    if cur.pop("cleared", None):
                        ch = True
                    if ch:
                        cur["mod"] = now
                        nm += 1
            if not nh and not nm and not nc:
                return {"ok": True, "hours": 0, "meta": 0, "comments": 0, "skipped": skipped, "nochange": True}
            out = json.dumps(d, ensure_ascii=False, separators=(",", ":"))
            if os.path.getmtime(p) != before:
                continue  # someone saved in the meantime: read again and redo
            tb_backup(p)
            tmp = p + ".tmp-wpp"
            try:
                with open(tmp, "w", encoding="utf-8") as f:
                    f.write(out)
                os.replace(tmp, p)
            except OSError:
                try:
                    os.remove(tmp)
                except OSError:
                    pass
                with open(p, "w", encoding="utf-8") as f:  # file locked for replacing: write in place
                    f.write(out)
            return {"ok": True, "hours": nh, "meta": nm, "comments": nc, "skipped": skipped, "mtime": os.path.getmtime(p)}
        raise ValueError("The file keeps changing (someone else is saving). Please try again.")


def tb_write(req):
    """The Teamboard tab merges with the file itself; this only writes the result (atomic, with a backup every 10 minutes)."""
    p = tb_path(req.get("path"))
    text = req.get("text") or ""
    d = json.loads(text)
    if not isinstance(d, dict) or not ("meta" in d or "hours" in d):
        raise ValueError("That is not Teamboard data.")
    with tb_lock:
        now = time.time()
        if now - tb_last_backup[0] > 600:
            tb_backup(p)
            tb_last_backup[0] = now
        tmp = p + ".tmp-wpp"
        try:
            with open(tmp, "w", encoding="utf-8") as f:
                f.write(text)
            os.replace(tmp, p)
        except OSError:
            try:
                os.remove(tmp)
            except OSError:
                pass
            with open(p, "w", encoding="utf-8") as f:
                f.write(text)
        return {"ok": True, "mtime": os.path.getmtime(p)}


tb_last_backup = [0.0]


def tb_newproject(req):
    """Add a project that exists only on the board (id new-xxxxxxxx), exactly like the board's own "New project"."""
    p = tb_path(req.get("path"))
    name = str(req.get("name") or "").strip()
    if not name:
        raise ValueError("Give the project a name.")
    with tb_lock:
        d = tb_load(p)
        key = name.lower()
        dele = d.get("deleted") or {}
        for r in d.get("projects") or []:
            if str(r[1]).strip().lower() == key and str(r[0]) not in dele:
                return {"ok": True, "exists": True, "id": str(r[0]), "name": r[1]}
        for c in d.get("custom") or []:
            if str(c.get("name", "")).strip().lower() == key and c.get("id") not in dele:
                return {"ok": True, "exists": True, "id": c["id"], "name": c["name"]}
        pid = "new-" + "".join(__import__("random").choice("abcdefghijklmnopqrstuvwxyz0123456789") for _ in range(8))
        d.setdefault("custom", []).append({"id": pid, "name": name, "country": str(req.get("country") or ""), "person": str(req.get("person") or ""),
                                           "status": "ON", "type": str(req.get("type") or "Greenfield"), "last": time.strftime("%Y-%m-%d"), "mod": int(time.time() * 1000)})
        tb_backup(p)
        out = json.dumps(d, ensure_ascii=False, separators=(",", ":"))
        tmp = p + ".tmp-wpp"
        try:
            with open(tmp, "w", encoding="utf-8") as f:
                f.write(out)
            os.replace(tmp, p)
        except OSError:
            with open(p, "w", encoding="utf-8") as f:
                f.write(out)
        return {"ok": True, "exists": False, "id": pid, "name": name}


# ---------------- shared Customer support file ----------------
cs_lock = threading.Lock()


def cs_path(p):
    p = os.path.normpath(str(p or "").strip().strip('"'))
    if not p.lower().endswith(".json"):
        raise ValueError("The Customer support file must be a .json file.")
    if os.path.abspath(p) in (os.path.abspath(PROFILE), os.path.abspath(PLANNING)):
        raise ValueError("That is one of this app's own data files.")
    return p


def cs_read(p):
    if not os.path.isfile(p):
        raise ValueError("File not found. Is the H: drive connected? (If this is the very first use, press Create file.)")
    d = load_json(p)
    if not isinstance(d, dict) or "items" not in d:
        raise ValueError("This does not look like a Customer support file.")
    return d


def cs_info(req):
    p = cs_path(req.get("path"))
    d = cs_read(p)
    dele = d.get("deleted") or {}
    return {"ok": True, "items": [i for i in d["items"] if i.get("id") not in dele], "mtime": os.path.getmtime(p)}


def cs_create(req):
    p = cs_path(req.get("path"))
    if os.path.exists(p):
        return {"ok": True, "existed": True}
    if not os.path.isdir(os.path.dirname(p)):
        raise ValueError("The folder does not exist. Is the H: drive connected?")
    with open(p, "w", encoding="utf-8") as f:
        json.dump({"format": "wcc-customer-service", "v": 1, "items": [], "deleted": {}}, f, ensure_ascii=False)
    return {"ok": True}


def cs_merge_item(cur, inc):
    out = dict(cur if (cur.get("mod", 0) > inc.get("mod", 0)) else inc)
    rep = {r["id"]: r for r in (cur.get("replies") or [])}
    for r in inc.get("replies") or []:
        o = rep.get(r["id"])
        if o is None or r.get("mod", r.get("ts", 0)) >= o.get("mod", o.get("ts", 0)):
            rep[r["id"]] = r
    out["replies"] = sorted(rep.values(), key=lambda r: r.get("ts", 0))
    return out


def cs_save(req):
    p = cs_path(req.get("path"))
    ops = req.get("items") or []
    dels = req.get("deleted") or []
    with cs_lock:
        d = cs_read(p)
        d.setdefault("deleted", {})
        now = int(time.time() * 1000)
        for it in ops:
            if it.get("id") in d["deleted"]:
                continue
            i = next((k for k, y in enumerate(d["items"]) if y.get("id") == it["id"]), -1)
            if i < 0:
                d["items"].append(it)
            else:
                d["items"][i] = cs_merge_item(d["items"][i], it)
        for x in dels:
            d["deleted"][x] = now
            d["items"] = [y for y in d["items"] if y.get("id") != x]
        write_atomic(p, json.dumps(d, ensure_ascii=False))
        return {"ok": True, "mtime": os.path.getmtime(p)}


def cs_img_dir(p):
    return os.path.join(os.path.dirname(cs_path(p)), "attachments")


def cs_put_img(req):
    d = cs_img_dir(req.get("path"))
    name = re.sub(r"[^A-Za-z0-9._-]", "", str(req.get("name") or ""))[:80]
    if not re.search(r"\.(png|jpg|jpeg|gif|webp)$", name, re.I):
        raise ValueError("Only images (png, jpg, gif, webp) can be attached.")
    data = base64.b64decode(req.get("data") or "")
    if len(data) > 8 * 1024 * 1024:
        raise ValueError("That image is larger than 8 MB.")
    os.makedirs(d, exist_ok=True)
    with open(os.path.join(d, name), "wb") as f:
        f.write(data)
    return {"ok": True, "name": name}


def cs_get_img(path, name):
    name = re.sub(r"[^A-Za-z0-9._-]", "", name)
    fp = os.path.join(cs_img_dir(path), name)
    with open(fp, "rb") as f:
        data = f.read()
    ext = name.rsplit(".", 1)[-1].lower()
    return data, {"png": "image/png", "jpg": "image/jpeg", "jpeg": "image/jpeg", "gif": "image/gif", "webp": "image/webp"}.get(ext, "application/octet-stream")


class H(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def _send(self, code, body, ctype="application/json"):
        if isinstance(body, str):
            body = body.encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", ctype + "; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _guard(self):
        # only our own page sends this header; other websites cannot (it forces a CORS preflight we never answer)
        if self.headers.get("X-App") != "1":
            self._send(403, '{"ok":false}')
            return False
        return True

    def do_GET(self):
        if self.path.split("?")[0] in ("/", "/index.html"):
            html = read(os.path.join(HERE, "app.html")).replace("__SEED__", current_state())
            self._send(200, html, "text/html")
        elif self.path.split("?")[0] == "/icon.ico":
            try:
                with open(os.path.join(HERE, "wcc-icon.ico"), "rb") as f:
                    data = f.read()
                self.send_response(200)
                self.send_header("Content-Type", "image/x-icon")
                self.send_header("Content-Length", str(len(data)))
                self.send_header("Cache-Control", "no-store")
                self.end_headers()
                self.wfile.write(data)
            except Exception:
                self._send(404, "{}")
        elif self.path.split("?")[0] == "/teamboard":
            try:
                html = read(os.path.join(HERE, "teamboard.html"))
                self._send(200, html, "text/html")
            except Exception:
                self._send(404, "teamboard.html is missing from the app folder", "text/plain")
        elif self.path.startswith("/api/tb/raw") or self.path.startswith("/api/cs/img"):
            if not self._guard():
                return
            try:
                q = parse_qs(urlparse(self.path).query)
                if self.path.startswith("/api/tb/raw"):
                    p = tb_path(q.get("path", [""])[0])
                    with open(p, "rb") as f:
                        data = f.read()
                    self.send_response(200)
                    self.send_header("Content-Type", "application/json; charset=utf-8")
                else:
                    data, ctype = cs_get_img(q.get("path", [""])[0], q.get("name", [""])[0])
                    self.send_response(200)
                    self.send_header("Content-Type", ctype)
                self.send_header("Content-Length", str(len(data)))
                self.send_header("Cache-Control", "no-store")
                self.end_headers()
                self.wfile.write(data)
            except Exception as e:
                self._send(404, json.dumps({"ok": False, "error": str(e)}))
        elif self.path.startswith("/api/where"):
            if not self._guard():
                return
            self._send(200, json.dumps({"ok": True, "app": HERE, "data": DATA_DIR}))
        elif self.path.startswith("/api/ping"):
            if not self._guard():
                return
            last_ping[0] = time.time()
            seen_ping[0] = True
            bye_at[0] = 0.0
            self._send(200, '{"ok":true}')
        else:
            self._send(404, "{}")

    def do_POST(self):
        if not self._guard():
            return
        n = int(self.headers.get("Content-Length") or 0)
        raw = self.rfile.read(n).decode("utf-8")
        if self.path == "/api/bye":
            bye_at[0] = time.time()
            self._send(200, '{"ok":true}')
        elif self.path == "/api/save":
            try:
                st = json.loads(raw)
                if not isinstance(st, dict) or "profile" not in st:
                    raise ValueError("unexpected data")
                save_state(st)
                self._send(200, '{"ok":true}')
            except Exception as e:
                self._send(500, json.dumps({"ok": False, "error": str(e)}))
        elif self.path == "/api/open":
            try:
                path = os.path.normpath(json.loads(raw)["path"].strip().strip('"'))
                if os.path.isdir(path):
                    target = path
                    if hasattr(os, "startfile"):
                        os.startfile(path)
                    else:
                        subprocess.Popen(["xdg-open", path])
                elif os.path.isfile(path):
                    target = os.path.dirname(path)
                    if hasattr(os, "startfile"):
                        subprocess.Popen('explorer /select,"%s"' % path)
                    else:
                        subprocess.Popen(["xdg-open", target])
                else:
                    raise FileNotFoundError("that path does not exist (is the H: drive connected?)")
                threading.Thread(target=bring_to_front, args=(target,), daemon=True).start()
                self._send(200, '{"ok":true}')
            except Exception as e:
                self._send(200, json.dumps({"ok": False, "error": str(e)}))
        elif self.path in ("/api/tb/info", "/api/tb/submit", "/api/tb/write", "/api/tb/newproject", "/api/cs/info", "/api/cs/save", "/api/cs/create", "/api/cs/img", "/api/aep/info", "/api/aep/run"):
            try:
                req = json.loads(raw)
                res = {"/api/tb/info": lambda: tb_info(req.get("path")), "/api/tb/submit": lambda: tb_submit(req),
                       "/api/tb/write": lambda: tb_write(req), "/api/tb/newproject": lambda: tb_newproject(req),
                       "/api/cs/info": lambda: cs_info(req), "/api/cs/save": lambda: cs_save(req),
                       "/api/cs/create": lambda: cs_create(req), "/api/cs/img": lambda: cs_put_img(req),
                       "/api/aep/info": lambda: aep_info(req), "/api/aep/run": lambda: aep_run(req)}[self.path]()
                self._send(200, json.dumps(res))
            except Exception as e:
                self._send(200, json.dumps({"ok": False, "error": str(e)}))
        else:
            self._send(404, "{}")


def find_browser():
    pf = [os.environ.get("ProgramFiles", r"C:\Program Files"), os.environ.get("ProgramFiles(x86)", r"C:\Program Files (x86)"),
          os.environ.get("LOCALAPPDATA", "")]
    for base in pf:
        for rel in (r"Microsoft\Edge\Application\msedge.exe", r"Google\Chrome\Application\chrome.exe"):
            p = os.path.join(base, rel)
            if os.path.exists(p):
                return p
    return None


def open_window(url):
    b = find_browser()
    if b:
        subprocess.Popen([b, "--app=" + url + "?wcc", "--window-size=1320,900"])
    else:
        webbrowser.open(url)


def main():
    url = "http://127.0.0.1:%d/" % PORT
    try:
        srv = ThreadingHTTPServer(("127.0.0.1", PORT), H)
    except OSError:  # already running: just open another window
        open_window(url)
        return
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    open_window(url)
    start = time.time()
    prev = time.time()
    while True:  # quit once every window has been closed
        time.sleep(2)
        now = time.time()
        full_backup()
        if now - prev > 20:  # the PC was asleep or locked: give the open window time to ping again
            last_ping[0] = now
        prev = now
        # main window closed (it said goodbye and nothing pinged since): quit soon.
        # No goodbye (window hidden, PC asleep, timers slowed down by the browser): wait much longer.
        if seen_ping[0] and bye_at[0] and now - bye_at[0] > 20 and last_ping[0] < bye_at[0]:
            break
        if seen_ping[0] and now - last_ping[0] > 6 * 3600:  # only a window that vanished without saying goodbye
            break
        if not seen_ping[0] and time.time() - start > 90:
            break
    srv.shutdown()


if __name__ == "__main__":
    main()
