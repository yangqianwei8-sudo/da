#!/bin/bash

# 华为路由器快速配置脚本

echo "=================================="
echo "  华为路由器配置向导"
echo "=================================="
echo ""

# 检查.env文件是否存在
if [ -f ".env" ]; then
    echo "检测到已存在 .env 文件"
    read -p "是否要覆盖现有配置? (y/n): " overwrite
    if [ "$overwrite" != "y" ]; then
        echo "已取消，保留现有配置"
        exit 0
    fi
fi

# 使用你提供的路由器信息
ROUTER_IP="192.168.100.1"
ROUTER_USERNAME="root"
ROUTER_PASSWORD="dzgqgZS6"
ROUTER_TYPE="huawei"

echo "使用以下默认配置："
echo "  路由器IP: $ROUTER_IP"
echo "  用户名: $ROUTER_USERNAME"
echo "  路由器类型: $ROUTER_TYPE"
echo ""

read -p "是否使用默认配置? (y/n): " use_default
if [ "$use_default" != "y" ]; then
    read -p "请输入路由器IP地址 [默认: $ROUTER_IP]: " input_ip
    ROUTER_IP=${input_ip:-$ROUTER_IP}
    
    read -p "请输入用户名 [默认: $ROUTER_USERNAME]: " input_username
    ROUTER_USERNAME=${input_username:-$ROUTER_USERNAME}
    
    read -p "请输入密码 [默认: $ROUTER_PASSWORD]: " input_password
    ROUTER_PASSWORD=${input_password:-$ROUTER_PASSWORD}
fi

# 生成.env文件
cat > .env << EOF
# Flask配置
SECRET_KEY=$(openssl rand -hex 32)
DEBUG=True
HOST=0.0.0.0
PORT=5000

# 华为路由器配置
ROUTER_IP=$ROUTER_IP
ROUTER_USERNAME=$ROUTER_USERNAME
ROUTER_PASSWORD=$ROUTER_PASSWORD
ROUTER_TYPE=$ROUTER_TYPE

# 连接设置
CONNECTION_TIMEOUT=10
SSH_PORT=22
HTTP_PORT=80

# 数据存储
DATA_DIR=./data
EOF

echo ""
echo "✅ 配置文件已创建: .env"
echo ""
echo "配置信息："
echo "  路由器IP: $ROUTER_IP"
echo "  用户名: $ROUTER_USERNAME"
echo "  路由器类型: $ROUTER_TYPE"
echo ""
echo "下一步："
echo "  1. 启动服务: python3.11 app.py"
echo "  2. 访问: http://localhost:5000"
echo "  3. 测试连接功能"
echo ""

