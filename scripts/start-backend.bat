@echo off
setlocal
cd /d "%~dp0..\backend"
echo Building EstateHub CRM API...
call mvnw.cmd -q -DskipTests package
if errorlevel 1 goto :failed
echo Starting API at http://localhost:8080/api ...
echo Swagger UI: http://localhost:8080/swagger-ui.html
java -jar target\real-estate-crm.jar
goto :eof
:failed
echo.
echo Build failed. Check the Maven output above and confirm Java 21+ is installed.
exit /b 1
