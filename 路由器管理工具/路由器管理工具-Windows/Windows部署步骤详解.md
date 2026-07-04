# Windows部署步骤详解

## 📋 完整步骤清单

### 第一步：下载项目文件

**选项A：下载压缩包（推荐）**
1. 找到文件：`路由器管理工具-Windows.tar.gz`
2. 下载到Windows电脑
3. 解压到任意位置（如：`C:\路由器管理工具`）

**选项B：直接复制文件夹**
1. 将整个 `路由器管理工具` 文件夹复制到Windows
2. 确保所有文件都在

### 第二步：安装Python 3.11

1. **下载Python**：
   - 访问：https://www.python.org/downloads/release/python-3119/
   - 或直接下载：https://www.python.org/ftp/python/3.11.9/python-3.11.9-amd64.exe

2. **安装步骤**：
   - 运行安装程序
   - ✅ **重要**：勾选 "Add Python to PATH"
   - 点击 "Install Now"
   - 等待安装完成

3. **验证安装**：
   - 按 `Win + R`，输入 `cmd`，回车
   - 输入：`python --version`
   - 应该显示：`Python 3.11.x`

### 第三步：安装依赖

1. **打开命令提示符**：
   - 在项目文件夹中，按住 `Shift` + 右键
   - 选择 "在此处打开PowerShell窗口" 或 "在此处打开命令窗口"

2. **安装依赖**：
   ```cmd
   pip install -r requirements.txt
   ```
   
   如果遇到权限问题：
   ```cmd
   python -m pip install --user -r requirements.txt
   ```

3. **等待安装完成**（可能需要几分钟）

### 第四步：配置环境

1. **创建配置文件**：
   - 如果解压后没有 `.env` 文件
   - 复制 `.env.huawei.example` 为 `.env`
   - 或手动创建 `.env` 文件

2. **配置文件内容**（已配置好，无需修改）：
   ```
   ROUTER_IP=192.168.100.1
   ROUTER_USERNAME=root
   ROUTER_PASSWORD=dzgqgZS6
   ROUTER_TYPE=huawei
   ```

### 第五步：启动服务

**方法1：使用启动脚本（最简单）**
- 双击 `start.bat`
- 等待服务启动

**方法2：使用命令提示符**
```cmd
cd 路由器管理工具
python app.py
```

**方法3：使用PowerShell**
```powershell
cd 路由器管理工具
python app.py
```

### 第六步：访问网页

1. **打开浏览器**
2. **访问地址**：
   - 路由器管理：http://localhost:5000
   - 家长控制：http://localhost:5000/parental

### 第七步：测试连接

1. 在路由器管理页面，点击 **"测试连接"** 按钮
2. 应该显示：
   - ✅ HTTP连接: ✓ 成功
   - ⚠️ SSH连接: 可能失败（不影响使用）

### 第八步：查看已导入的设备

1. 访问：http://localhost:5000/parental
2. 应该能看到 **17个已导入的设备**
3. 可以为设备设置名称和所有者

### 第九步：创建时间规则

1. 点击 **"新建规则"** 按钮
2. 设置规则：
   - 规则名称：例如 "工作日手机限制"
   - 选择目标设备（可多选）
   - 规则类型：每日时长限制 或 时间段控制
   - 设置参数（时长、时间段等）
   - 选择适用日期
3. 点击 **"创建规则"**

### 第十步：开始管理

规则创建后，系统会自动：
- ✅ 每分钟检查设备状态
- ✅ 应用时间规则
- ✅ 自动禁止/允许设备访问

## 🎯 快速验证清单

完成部署后，检查以下项目：

- [ ] Python 3.11已安装并可用
- [ ] 所有依赖已安装（无错误）
- [ ] 服务成功启动（看到 "Running on http://0.0.0.0:5000"）
- [ ] 浏览器可以访问 http://localhost:5000
- [ ] 测试连接显示HTTP连接成功
- [ ] 家长控制页面显示17个设备
- [ ] 可以创建规则

## ⚠️ 常见问题快速解决

### 问题1：双击start.bat没有反应
**解决**：右键 → 以管理员身份运行

### 问题2：提示"python不是内部或外部命令"
**解决**：
1. 重新安装Python，确保勾选 "Add Python to PATH"
2. 或使用完整路径：`C:\Python311\python.exe app.py`

### 问题3：端口5000被占用
**解决**：
1. 修改 `.env` 文件：`PORT=5001`
2. 访问：http://localhost:5001

### 问题4：无法连接路由器
**解决**：
1. 确保Windows电脑连接到路由器WiFi
2. 在浏览器测试：http://192.168.100.1
3. 检查防火墙设置

### 问题5：依赖安装失败
**解决**：
```cmd
python -m pip install --upgrade pip
pip install -r requirements.txt
```

## 📞 需要帮助？

如果遇到问题：
1. 查看 `Windows部署指南.md` 获取详细说明
2. 查看 `路由器连接问题排查.md` 排查连接问题
3. 提供错误信息，我会帮你解决

## 🎉 完成！

部署完成后，你就可以：
- ✅ 实时查看所有连接设备
- ✅ 创建灵活的时间规则
- ✅ 自动管理小孩的上网时间
- ✅ 查看使用统计

开始享受智能家长控制吧！

