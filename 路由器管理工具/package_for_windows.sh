#!/bin/bash

# Windows打包脚本
# 将项目文件打包，方便传输到Windows

echo "=========================================="
echo "  打包项目文件（Windows版本）"
echo "=========================================="
echo ""

PACKAGE_NAME="路由器管理工具-Windows"
OUTPUT_DIR="./${PACKAGE_NAME}"

# 创建输出目录
rm -rf "$OUTPUT_DIR"
mkdir -p "$OUTPUT_DIR"

echo "正在复制文件..."

# 复制Python文件
cp *.py "$OUTPUT_DIR/" 2>/dev/null

# 复制配置文件
cp requirements.txt "$OUTPUT_DIR/" 2>/dev/null
cp .env.huawei.example "$OUTPUT_DIR/" 2>/dev/null
cp start.bat "$OUTPUT_DIR/" 2>/dev/null
cp 一键安装依赖.bat "$OUTPUT_DIR/" 2>/dev/null
cp 在Windows上检查文件.bat "$OUTPUT_DIR/" 2>/dev/null

# 复制前端文件
mkdir -p "$OUTPUT_DIR/templates"
cp templates/*.html "$OUTPUT_DIR/templates/" 2>/dev/null

mkdir -p "$OUTPUT_DIR/static/css"
cp static/css/*.css "$OUTPUT_DIR/static/css/" 2>/dev/null

mkdir -p "$OUTPUT_DIR/static/js"
cp static/js/*.js "$OUTPUT_DIR/static/js/" 2>/dev/null

# 复制文档
cp README.md "$OUTPUT_DIR/" 2>/dev/null
cp Windows*.md "$OUTPUT_DIR/" 2>/dev/null
cp Windows*.txt "$OUTPUT_DIR/" 2>/dev/null
cp 华为路由器配置说明.md "$OUTPUT_DIR/" 2>/dev/null
cp 快速启动.md "$OUTPUT_DIR/" 2>/dev/null
cp 打包说明.md "$OUTPUT_DIR/" 2>/dev/null
cp 文件清单.txt "$OUTPUT_DIR/" 2>/dev/null

# 创建docs目录
mkdir -p "$OUTPUT_DIR/docs"
cp docs/*.md "$OUTPUT_DIR/docs/" 2>/dev/null

# 创建README
cat > "$OUTPUT_DIR/README-Windows.txt" << 'EOF'
========================================
路由器管理工具 - Windows版本
========================================

快速开始：
1. 安装Python 3.11（如果还没有）
2. 双击 start.bat 启动
3. 访问 http://localhost:5000

详细说明请查看：
- Windows部署指南.md
- Windows快速开始.txt

========================================
EOF

echo "✓ 文件复制完成"
echo ""

# 创建压缩包
echo "正在创建压缩包..."
tar -czf "${PACKAGE_NAME}.tar.gz" "$OUTPUT_DIR" 2>/dev/null || zip -r "${PACKAGE_NAME}.zip" "$OUTPUT_DIR" 2>/dev/null

if [ -f "${PACKAGE_NAME}.tar.gz" ] || [ -f "${PACKAGE_NAME}.zip" ]; then
    echo "✓ 压缩包创建成功"
    if [ -f "${PACKAGE_NAME}.tar.gz" ]; then
        echo "  文件: ${PACKAGE_NAME}.tar.gz"
        ls -lh "${PACKAGE_NAME}.tar.gz"
    fi
    if [ -f "${PACKAGE_NAME}.zip" ]; then
        echo "  文件: ${PACKAGE_NAME}.zip"
        ls -lh "${PACKAGE_NAME}.zip"
    fi
else
    echo "⚠ 压缩包创建失败，但文件夹已准备好: $OUTPUT_DIR"
fi

echo ""
echo "=========================================="
echo "  打包完成！"
echo "=========================================="
echo ""
echo "下一步："
echo "1. 下载压缩包或文件夹到Windows电脑"
echo "2. 解压（如果是压缩包）"
echo "3. 按照 Windows部署指南.md 操作"
echo ""

