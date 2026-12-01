@echo off
echo Starting EstateHub CRM API and web app in separate windows...
start "EstateHub API - port 8080" cmd /c "%~dp0start-backend.bat"
start "EstateHub Web - port 5173" cmd /c "%~dp0start-frontend.bat"
echo.
echo Wait for "Started RealEstateCrmApplication" in the API window, then open http://localhost:5173
