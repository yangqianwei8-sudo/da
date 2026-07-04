# Windows部署指南

## 快速开始

### 步骤1：安装Python 3.11

1. 下载Python 3.11：
   - 访问：https://www.python.org/downloads/
   - 下载 Windows installer (64-bit)
   - 或直接下载：https://www.python.org/ftp/python/3.11.9/python-3.11.9-amd64.exe

2. 安装Python：
   - 运行下载的安装程序
   - **重要**：勾选 "Add Python to PATH"
   - 选择 "Install Now"
   - 等待安装完成

3. 验证安装：
   ```cmd
   python --version
   ```
   应该显示：`Python 3.11.x`

### 步骤2：准备项目文件

#### 方法1：从服务器下载（推荐）

1. 将整个 `路由器管理工具` 文件夹复制到Windows电脑
2. 可以通过以下方式：
   - 使用SCP/SFTP工具
   - 使用Git（如果项目在Git仓库中）
   - 使用文件共享
   - 压缩后通过其他方式传输

#### 方法2：重新创建项目结构

如果无法直接复制，可以：
1. 在Windows上创建文件夹：`路由器管理工具`
2. 复制所有 `.py` 文件
3. 复制 `templates` 和 `static` 文件夹
4. 复制 `requirements.txt` 和配置文件

### 步骤3：安装依赖

1. 打开命令提示符（CMD）或PowerShell
2. 进入项目目录：
   ```cmd
   cd 路由器管理工具
   ```
3. 安装依赖：
   ```cmd
   pip install -r requirements.txt
   ```
   
   如果遇到权限问题，使用：
   ```cmd
   pip install --user -r requirements.txt
   ```

### 步骤4：配置环境

1. 创建 `.env` 文件（如果还没有）：
   ```cmd
   copy .env.huawei.example .env
   ```
   或手动创建 `.env` 文件，内容：
   ```
   SECRET_KEY=your-secret-key-here
   DEBUG=True
   HOST=0.0.0.0
   PORT=5000
   
   ROUTER_IP=192.168.100.1
   ROUTER_USERNAME=root
   ROUTER_PASSWORD=dzgqgZS6
   ROUTER_TYPE=huawei
   
   CONNECTION_TIMEOUT=10
   SSH_PORT=22
   HTTP_PORT=80
   
   DATA_DIR=./data
   ```

### 步骤5：运行服务

1. 在项目目录中运行：
   ```cmd
   python app.py
   ```

2. 看到以下输出表示启动成功：
   ```
   家长控制调度器已启动，检查间隔: 60秒
   所有模块初始化成功
    * Serving Flask app 'app'
    * Debug mode: on
    * Running on http://0.0.0.0:5000
   ```

3. 打开浏览器访问：
   - 路由器管理：http://localhost:5000
   - 家长控制：http://localhost:5000/parental

### 步骤6：测试连接

1. 在浏览器中点击"测试连接"按钮
2. 应该显示：
   - HTTP连接: ✓ 成功
   - SSH连接: 可能失败（如果SSH未开启，不影响使用）

## 常见问题

### Q1: 提示 "python不是内部或外部命令"

**解决：**
1. 检查Python是否安装：`python --version`
2. 如果没有，重新安装Python并勾选 "Add Python to PATH"
3. 或使用完整路径：`C:\Python311\python.exe app.py`

### Q2: 提示 "pip不是内部或外部命令"

**解决：**
1. 使用：`python -m pip install -r requirements.txt`
2. 或重新安装Python

### Q3: 端口5000被占用

**解决：**
1. 修改 `.env` 文件中的 `PORT=5000` 为其他端口，如 `PORT=5001`
2. 或关闭占用5000端口的程序

### Q4: 无法访问路由器

**解决：**
1. 确保Windows电脑连接到路由器的WiFi或网线
2. 在浏览器中测试：http://192.168.100.1
3. 检查防火墙是否阻止了连接

### Q5: 导入模块失败

**解决：**
1. 确保安装了所有依赖：`pip install -r requirements.txt`
2. 如果某个模块安装失败，单独安装：
   ```cmd
   pip install flask flask-cors flask-socketio requests paramiko netmiko python-dotenv eventlet beautifulsoup4 urllib3
   ```

## 创建启动脚本（可选）

创建 `start.bat` 文件，内容：
```batch
@echo off
echo 启动路由器管理工具...
cd /d %~dp0
python app.py
pause
```

双击 `start.bat` 即可启动服务。

## 设置为Windows服务（高级）

如果需要开机自启动，可以使用：
- NSSM (Non-Sucking Service Manager)
- 或使用任务计划程序

## 下一步

服务启动后：
1. 访问 http://localhost:5000/parental
2. 查看已导入的17个设备
3. 为设备设置名称和所有者
4. 创建时间规则
5. 开始管理！

## 需要帮助？

如果遇到问题，请提供：
1. 错误信息
2. Python版本：`python --version`
3. 操作系统版本

我会帮你解决！

