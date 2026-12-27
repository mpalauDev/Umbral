@echo off
title Umbral (cierra esta ventana para apagar el juego)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0servidor.ps1"
if errorlevel 1 pause
