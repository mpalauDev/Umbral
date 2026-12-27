@echo off
title Umbral editor (cierra esta ventana para apagar el editor)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0servidor.ps1" -Pagina editor.html
if errorlevel 1 pause
