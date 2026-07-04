@echo off
chcp 65001 >nul
echo ========================================
echo   文件完整性检查
echo ========================================
echo.

set MISSING=0

echo [检查] Python核心文件...
if exist app.py (echo   ✓ app.py) else (echo   ✗ app.py 缺失 & set /a MISSING+=1)
if exist config.py (echo   ✓ config.py) else (echo   ✗ config.py 缺失 & set /a MISSING+=1)
if exist router_connection.py (echo   ✓ router_connection.py) else (echo   ✗ router_connection.py 缺失 & set /a MISSING+=1)
if exist huawei_router.py (echo   ✓ huawei_router.py) else (echo   ✗ huawei_router.py 缺失 & set /a MISSING+=1)
if exist device_manager.py (echo   ✓ device_manager.py) else (echo   ✗ device_manager.py 缺失 & set /a MISSING+=1)
if exist parental_control.py (echo   ✓ parental_control.py) else (echo   ✗ parental_control.py 缺失 & set /a MISSING+=1)
if exist router_access_control.py (echo   ✓ router_access_control.py) else (echo   ✗ router_access_control.py 缺失 & set /a MISSING+=1)
if exist scheduler.py (echo   ✓ scheduler.py) else (echo   ✗ scheduler.py 缺失 & set /a MISSING+=1)

echo.
echo [检查] 启动脚本...
if exist start.bat (echo   ✓ start.bat) else (echo   ✗ start.bat 缺失 & set /a MISSING+=1)
if exist 一键安装依赖.bat (echo   ✓ 一键安装依赖.bat) else (echo   ✗ 一键安装依赖.bat 缺失 & set /a MISSING+=1)

echo.
echo [检查] 配置文件...
if exist requirements.txt (echo   ✓ requirements.txt) else (echo   ✗ requirements.txt 缺失 & set /a MISSING+=1)
if exist .env.huawei.example (echo   ✓ .env.huawei.example) else (echo   ✗ .env.huawei.example 缺失 & set /a MISSING+=1)

echo.
echo [检查] 前端文件...
if exist templates\index.html (echo   ✓ templates\index.html) else (echo   ✗ templates\index.html 缺失 & set /a MISSING+=1)
if exist templates\parental_control.html (echo   ✓ templates\parental_control.html) else (echo   ✗ templates\parental_control.html 缺失 & set /a MISSING+=1)
if exist static\css\style.css (echo   ✓ static\css\style.css) else (echo   ✗ static\css\style.css 缺失 & set /a MISSING+=1)
if exist static\css\parental_control.css (echo   ✓ static\css\parental_control.css) else (echo   ✗ static\css\parental_control.css 缺失 & set /a MISSING+=1)
if exist static\js\app.js (echo   ✓ static\js\app.js) else (echo   ✗ static\js\app.js 缺失 & set /a MISSING+=1)
if exist static\js\parental_control.js (echo   ✓ static\js\parental_control.js) else (echo   ✗ static\js\parental_control.js 缺失 & set /a MISSING+=1)

echo.
echo ========================================
if %MISSING%==0 (
    echo   所有文件完整 ✓
    echo ========================================
    echo.
    echo 可以开始使用了！
    echo 下一步：运行 一键安装依赖.bat
) else (
    echo   发现 %MISSING% 个文件缺失 ✗
    echo ========================================
    echo.
    echo 请重新下载最新版本的压缩包
)
echo.
pause

