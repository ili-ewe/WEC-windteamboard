WCC app - version 5.10
=============================

REQUIREMENT
  Python. If it is missing, install "Anaconda" from the Company Portal (once).

IMPORTANT: KEEP THE APP ON YOUR OWN COMPUTER
  The H: drive holds the MASTER copy that everyone installs from. It is replaced with every new version.
  Never open the app from there and never work in it: your changes would be lost, or they would overwrite
  the main file for the whole team. "Install or update.bat" makes YOUR OWN copy on your computer.
  There you can create projects, sections, tables and countries and change the themes. Everything is saved
  as .json files in your data folder; a new version never deletes them and you can load them again
  (Settings > Data & backups, Settings > Countries).

INSTALL OR UPDATE
  1. Close the app if it is running (wait about 20 seconds).
  2. Double-click "Install or update.bat".
  3. Press Enter to accept the folder, or type your existing app folder to UPDATE it.
     Updating never touches your data (projects, Planning, settings). A backup is made first.
  4. Start the app from the "WCC app v..." shortcut (the version number is in its name; an update replaces the old shortcut).

TEST FIRST
  Answer "y" to the TEST question. The test app uses a separate folder, shortcut ("WCC app (TEST)")
  and port, so it can run next to your real app without sharing anything with it.

APPS TAB (Scaler, Handovers, windPRO AEP series)
  windPRO AEP series is a separate program. Its MASTER folder is on the H: drive: it holds the Setup.exe files
  and new versions are added there. Set it once in Settings > Shared files (or the card's "Folders" button).
  YOUR INSTALLATION is local, on your own computer, in the folder you choose in its installer: press Install
  on the card, then Open. When a newer Setup.exe appears on H:, the card offers Update. It never updates by itself.

WHAT IS IN THIS FOLDER
  app\                 the app files that are installed
  source\              maintainer kit (rebuild the app from its modules; see source\README-MAINTAINER.txt)
  MANUAL.html          the manual (also inside the app: Settings > Help)

Shared files are NOT installed here: the Teamboard file and the customer-service folder stay on the H: drive
(customer-service\ stays inside "WCC app" on H:).
