@echo off
title Umbral catalogos (cierra esta ventana para apagarlos)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0servidor.ps1" -Pagina catalogos.html
if errorlevel 1 pause
