@echo off
chcp 65001 >nul
echo ========================================
echo   安装Python依赖
echo ========================================
echo.

REM 检查Python
python --version >nul 2>&1
if errorlevel 1 (
    echo [错误] 未找到Python
    echo 请先安装Python 3.11
    echo 下载地址: https://www.python.org/downloads/
    pause
    exit /b 1
)

echo [信息] Python版本:
python --version
echo.

echo [信息] 升级pip...
python -m pip install --upgrade pip
echo.

echo [信息] 安装依赖包...
echo 这可能需要几分钟，请耐心等待...
echo.

pip install -r requirements.txt

if errorlevel 1 (
    echo.
    echo [错误] 安装失败，尝试使用用户模式安装...
    python -m pip install --user -r requirements.txt
)

if errorlevel 1 (
    echo.
    echo [错误] 安装仍然失败
    echo 请检查网络连接或手动安装：
    echo   pip install flask flask-cors flask-socketio requests paramiko netmiko python-dotenv eventlet
    pause
    exit /b 1
)

echo.
echo ========================================
echo   安装完成！
echo ========================================
echo.
echo 下一步：运行 start.bat 启动服务
echo.
pause
