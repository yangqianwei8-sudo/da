@echo off
chcp 65001 >nul
echo ========================================
echo   路由器管理工具 - Windows启动脚本
echo ========================================
echo.

REM 检查Python是否安装
python --version >nul 2>&1
if errorlevel 1 (
    echo [错误] 未找到Python，请先安装Python 3.11
    echo 下载地址: https://www.python.org/downloads/
    pause
    exit /b 1
)

echo [信息] Python已安装
python --version

echo.
echo [信息] 检查依赖...
pip show flask >nul 2>&1
if errorlevel 1 (
    echo [信息] 正在安装依赖...
    pip install -r requirements.txt
    if errorlevel 1 (
        echo [错误] 依赖安装失败
        pause
        exit /b 1
    )
) else (
    echo [信息] 依赖已安装
)

echo.
echo [信息] 检查配置文件...
if not exist .env (
    echo [警告] 未找到.env文件
    if exist .env.huawei.example (
        echo [信息] 正在创建配置文件...
        copy .env.huawei.example .env >nul
        echo [信息] 配置文件已创建，请检查配置是否正确
    ) else (
        echo [错误] 未找到配置文件模板
    )
)

echo.
echo ========================================
echo   启动服务...
echo ========================================
echo.
echo 访问地址:
echo   路由器管理: http://localhost:5000
echo   家长控制:   http://localhost:5000/parental
echo.
echo 按 Ctrl+C 停止服务
echo.

python app.py

pause

