MAINTAINER KIT
==============
Rebuild the app from its modules (needs Python 3 and Node.js only for make_tb.py's neighbour tests - Python alone is enough to build):

  python make_tb.py     -> teamboard.html   (the shared board, patched to read/write through the app)
  python build.py       -> app.html         (the whole app)

Then copy app.html, teamboard.html, WindParkProjects.pyw, wcc-icon.ico, default_projects.json into ..\app\ ,
raise the number in ..\app\VERSION and give the package folder to the team (they run "Install or update.bat").

Modules:  core.js (countries, wizard, appearance)  shell.js (header, settings)  tbview.js (Teamboard tab, pending queue, new projects)
          cs.js (customer support)  handover.js (handovers)  help.js (manual, walk-through)  data.js (state layer)  migrate.js (data migrations)
          home.js project.js table.js scaler.js board.js i18n.js css3.txt   template.html = the original single-page shell
Data format: see data.js (state version) and migrate.js. Never change a saved field's meaning without adding a migration.
make_tb.py needs src\board_src.html = the team board HTML as written by its author (re-run it when that file changes).
