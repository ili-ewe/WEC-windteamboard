WIND TEAM BOARD – how to set it up and use it
==============================================

Files in this folder
  Wind-team-board.html   the board – this is the file everyone opens
  team-board-data.json   the shared data: statuses, hours, comments, new projects
  README.txt             this note

IMPORTANT: never rename, move or open team-board-data.json by hand.
The board reads and writes it for you. Opening it in a browser just
shows raw text – that is normal, close it and open the .html instead.

First-time setup (once, by Elena)
  1. Put this folder where the whole team has it, e.g. H:\...\wind-team-board.
     Note: it must NOT be inside C:\Users\...\AppData – Edge blocks that.
  2. If you already have a team-board-data.json with the team's data,
     keep YOUR file and do not copy the empty one from this package.
     The empty team-board-data.json is only for a brand-new board.

Each colleague (once)
  1. In File Explorer double-click Wind-team-board.html (opens in Edge).
     Do not open it from a SharePoint web page – that only downloads it.
  2. A yellow bar says "Shared team file not connected".
     Click "Connect shared file…" and choose team-board-data.json in the
     same folder. Allow Edge to edit the file ("Allow on every visit").
     The header turns green: "Shared team file connected".
     Never use "Create team-board-data.json…" when the file already exists.
  3. Done. Next time the board connects by itself (or asks for one click).

Using the board
  Tabs      Board (all projects), Planned, Ongoing (in progress / in review
            / blocked), Done.
  Columns   Country, Project (SharePoint ON/OFF tag), Responsible, Status,
            Priority, Due, Hours, Comments. Everything except Country/
            Project of SharePoint projects can be changed directly in the row.
  Status    No status, Planned, In progress, In review, Blocked, Done.
  ▶ arrow   Opens the project: log hours (date, person, hours, what was done)
            and write workflow comments.
  ⧉ button  Duplicate a project for a new round (e.g. "Zlotow (2)").
  + New project  adds a project that is not in SharePoint (marked ✎).
  Filters   search, person, country, status, SharePoint status,
            "only with hours or comments".
  Export to Excel  Hours log (one row per entry), hours per person,
            comments, projects, team summary – follows the active filters.
  Backup    downloads a safety copy of team-board-data.json.

Live sharing
  Every change is written to team-board-data.json and appears on the
  colleagues' screens within about 8 seconds. Works in Microsoft Edge and
  Google Chrome; not in Firefox.

Project list
  The 1,457 projects come from the SharePoint list "Wind Project"
  (snapshot 05.10.2026). To refresh it, ask Claude; you then only replace
  Wind-team-board.html – the data file stays untouched.
