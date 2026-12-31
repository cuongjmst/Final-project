@echo off
title MedCare HMS Launcher
echo ========================================================================
echo   MedCare HMS - He thong Quan ly Phong kham & Dat lich Kham Thong Minh
echo ========================================================================
echo.
start "MedCare HMS Backend (8084)" cmd /k "cd /d %~dp0backend && mvnw.cmd spring-boot:run"
timeout /t 4 /nobreak >nul
start "MedCare HMS Frontend (5177)" cmd /k "cd /d %~dp0frontend && npm run dev"
echo   - Backend API : http://localhost:8084/api/v1/health
echo   - Frontend UI : http://localhost:5177
echo   (Hay cau hinh file .env truoc khi khoi chay; xem .env.example)
pause
