@echo off
chcp 65001 > nul
title QA Tracker Server

echo.
echo =============================================
echo   QA TRACKER - KHOI DONG SERVER LOCAL
echo =============================================
echo.

REM Cap nhat du lieu Excel truoc
echo [1/2] Cap nhat du lieu tu file Excel...
python "%~dp0convert_data.py" --auto

echo.
echo [2/2] Khoi dong server tai http://localhost:8765
echo.
echo  >>> Mo trinh duyet vao: http://localhost:8765
echo  >>> Nhan Ctrl+C de dung server
echo.

REM Mo trinh duyet sau 2 giay
start /min "" cmd /c "timeout /t 2 /nobreak > nul && start http://localhost:8765"

REM Chay server
python -m http.server 8765 --directory "%~dp0"

pause
