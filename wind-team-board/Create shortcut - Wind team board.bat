@echo off
title Wind team board - create shortcut
set "EDGE=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not exist "%EDGE%" set "EDGE=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if not exist "%EDGE%" set "EDGE=%LocalAppData%\Microsoft\Edge\Application\msedge.exe"
set "BOARD=%~dp0Wind-team-board.html"
set "BOARDURL=file:///%BOARD:\=/%"
echo Creating the shortcut "Wind team board" on your Desktop ...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$q=[char]34; $s=(New-Object -ComObject WScript.Shell).CreateShortcut([Environment]::GetFolderPath('Desktop')+'\Wind team board.lnk'); $s.TargetPath=$env:EDGE; $s.Arguments='--app='+$q+$env:BOARDURL+$q; $s.WorkingDirectory=$env:TEMP; $s.Description='Wind projects - team board'; $s.Save(); Write-Host 'Done.'"
echo.
echo Now right-click the shortcut "Wind team board" on your Desktop and choose "Pin to taskbar"
echo (or drag it onto the taskbar).
echo.
pause
