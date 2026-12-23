@echo off
rem Roda o scanner direto do codigo (sem .exe, sem atualizar sozinho). Na 1a vez instala as bibliotecas.
cd /d "%~dp0"
where py >nul 2>nul && (set PY=py) || (set PY=python)
if not exist ".deps_ok" (
  echo Instalando bibliotecas, so na primeira vez...
  %PY% -m pip install mss numpy pillow scipy winrt-runtime winrt-Windows.Media.Ocr winrt-Windows.Graphics.Imaging winrt-Windows.Storage.Streams winrt-Windows.Foundation winrt-Windows.Foundation.Collections winrt-Windows.Globalization
  if errorlevel 1 (echo Falhou a instalacao. Confira se o Python esta instalado. & pause & exit /b 1)
  echo ok> .deps_ok
)
%PY% sp_gui.py
if errorlevel 1 pause
