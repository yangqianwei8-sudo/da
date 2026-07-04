#!/bin/bash

# 路由器管理工具启动脚本

echo "=================================="
echo "  路由器管理工具"
echo "=================================="
echo ""

# 检查Python版本
python_version=$(python3 --version 2>&1)
if [ $? -ne 0 ]; then
    echo "错误: 未找到Python3，请先安装Python 3.8+"
    exit 1
fi
echo "✓ Python版本: $python_version"

# 检查虚拟环境
if [ ! -d "venv" ]; then
    echo "创建虚拟环境..."
    python3 -m venv venv
fi

# 激活虚拟环境
echo "激活虚拟环境..."
source venv/bin/activate

# 安装依赖
echo "检查依赖..."
if [ ! -f "venv/.deps_installed" ]; then
    echo "安装Python依赖..."
    pip install -r requirements.txt
    touch venv/.deps_installed
else
    echo "✓ 依赖已安装"
fi

# 检查.env文件
if [ ! -f ".env" ]; then
    echo "警告: 未找到.env文件，请复制.env.example并配置"
    if [ -f ".env.example" ]; then
        echo "提示: 运行 cp .env.example .env 创建配置文件"
    fi
fi

# 启动应用
echo ""
echo "启动服务器..."
echo "访问地址: http://localhost:5000"
echo "家长控制: http://localhost:5000/parental"
echo "按 Ctrl+C 停止服务器"
echo ""

# 尝试使用python3.11，如果不存在则使用python3
if command -v python3.11 &> /dev/null; then
    python3.11 app.py
else
    python3 app.py
fi

