# 路由器管理工具

一个现代化的家庭路由器管理工具，支持通过Web界面管理路由器设置、查看连接设备、监控网络状态等功能。

## 功能特性

### 基础功能
- ✅ **设备管理**：查看所有已连接的设备（IP、MAC地址、主机名）
- ✅ **WiFi管理**：查看WiFi设置（SSID、安全类型、信道等）
- ✅ **网络状态**：实时监控路由器状态（WAN IP、连接状态、运行时间等）
- ✅ **系统操作**：支持重启路由器、测试连接等操作
- ✅ **实时更新**：WebSocket支持实时状态更新
- ✅ **现代化UI**：美观的响应式Web界面

### 家长控制功能 ⭐ 新增
- ✅ **设备识别**：自动识别设备类型（手机、平板、电脑、电视）
- ✅ **时间控制**：精确控制每个设备的上网时间段和每日总时长
- ✅ **灵活规则**：支持工作日/周末、不同时间段、不同设备的不同规则
- ✅ **实时监控**：实时查看设备使用情况和剩余时间
- ✅ **自动执行**：自动启用/禁用设备网络访问，无需手动干预
- ✅ **使用统计**：记录每日使用时长，生成使用报告
- ✅ **快速控制**：一键断网、临时允许等便捷操作

## 技术栈

- **后端**：Python 3.8+、Flask、Flask-SocketIO
- **前端**：HTML5、CSS3、JavaScript、Socket.IO
- **连接方式**：SSH、HTTP API
- **依赖管理**：pip + requirements.txt

## 安装步骤

### 1. 安装Python依赖

```bash
cd 路由器管理工具
pip install -r requirements.txt
```

### 2. 配置环境变量

复制 `.env.example` 为 `.env` 并修改配置：

```bash
# 路由器配置
ROUTER_IP=192.168.1.1          # 你的路由器IP地址
ROUTER_USERNAME=admin          # 路由器登录用户名
ROUTER_PASSWORD=admin          # 路由器登录密码
ROUTER_TYPE=generic            # 路由器类型（generic/tplink/huawei等）

# Flask配置
SECRET_KEY=your-secret-key-here
DEBUG=True
HOST=0.0.0.0
PORT=5000
```

### 3. 启动服务

```bash
# 使用python3.11（推荐，因为依赖安装在此版本）
python3.11 app.py

# 或使用启动脚本
./run.sh

# 如果系统默认python3版本正确，也可以直接使用
python3 app.py
```

### 4. 访问Web界面

- **路由器管理**：`http://localhost:5000`
- **家长控制**：`http://localhost:5000/parental`

## 使用说明

### 连接路由器

1. 确保你的电脑和路由器在同一网络
2. 在 `.env` 文件中配置正确的路由器IP、用户名和密码
3. 点击"测试连接"按钮验证连接

### 查看设备

- 设备列表会自动刷新，显示所有已连接的设备
- 可以查看每个设备的IP地址、MAC地址和连接状态

### 管理WiFi

- 查看当前WiFi的SSID、安全类型、信道等信息
- 修改WiFi设置功能（需要根据具体路由器型号实现）

### 系统操作

- **测试连接**：验证与路由器的SSH和HTTP连接
- **重启路由器**：远程重启路由器（请谨慎使用）

## 路由器支持

### 已支持的路由器

- ✅ **华为路由器** (huawei): 支持华为OptiXstar系列，使用HTTP API
  - 型号: HG8145B7N-50 等
  - 管理方式: HTTP API + Session Token
  - 详细配置: 参考 [华为路由器配置说明.md](华为路由器配置说明.md)

- ✅ **通用路由器** (generic): 通过SSH连接，支持大多数Linux-based路由器

### 计划支持

- TP-Link
- 小米
- 华硕
- 其他支持SSH或HTTP API的路由器

### 扩展支持新品牌

在 `router_connection.py` 中添加新的路由器类：

```python
class TPLinkRouter(RouterConnection):
    """TP-Link路由器实现"""
    def get_connected_devices(self):
        # 实现TP-Link特定的设备获取逻辑
        pass
```

## 项目结构

```
路由器管理工具/
├── app.py                      # Flask应用主文件
├── config.py                   # 配置文件
├── router_connection.py        # 路由器连接模块
├── device_manager.py           # 设备管理模块
├── parental_control.py        # 家长控制模块
├── router_access_control.py   # 路由器访问控制模块
├── scheduler.py                # 定时任务调度器
├── requirements.txt            # Python依赖
├── .env.example               # 环境变量示例
├── templates/                  # HTML模板
│   ├── index.html             # 主页面
│   └── parental_control.html  # 家长控制页面
├── static/                     # 静态资源
│   ├── css/
│   │   ├── style.css
│   │   └── parental_control.css
│   └── js/
│       ├── app.js
│       └── parental_control.js
├── docs/                       # 文档
│   ├── 家长控制方案.md
│   └── 家长控制使用指南.md
├── data/                       # 数据存储（自动创建）
│   ├── devices.json           # 设备信息
│   ├── rules.json             # 规则配置
│   ├── usage.json             # 使用记录
│   └── control.json           # 控制状态
└── README.md                   # 项目文档
```

## API接口

### GET /api/status
获取路由器状态

### GET /api/devices
获取已连接设备列表

### GET /api/wifi
获取WiFi信息

### POST /api/wifi
更新WiFi设置（待实现）

### POST /api/restart
重启路由器

### POST /api/connection/test
测试路由器连接

### 家长控制API

### GET /api/parental/devices
获取家长控制设备列表

### POST /api/parental/devices
注册/更新设备

### PUT /api/parental/devices/<mac>
更新设备信息

### POST /api/parental/devices/<mac>/block
禁止设备访问

### POST /api/parental/devices/<mac>/unblock
允许设备访问

### POST /api/parental/devices/<mac>/temporary-allow
临时允许设备（30分钟）

### GET /api/parental/rules
获取所有规则

### POST /api/parental/rules
创建规则

### PUT /api/parental/rules/<rule_id>
更新规则

### DELETE /api/parental/rules/<rule_id>
删除规则

### GET /api/parental/usage/<mac>
获取设备使用统计

### POST /api/parental/block-all
禁止所有儿童设备

### POST /api/parental/unblock-all
允许所有儿童设备

## 注意事项

1. **安全性**：生产环境请修改 `SECRET_KEY`，并考虑添加身份验证
2. **权限**：确保路由器账户有足够的权限执行管理操作
3. **网络**：工具需要与路由器在同一局域网内
4. **兼容性**：不同品牌的路由器可能需要不同的实现方式

## 故障排除

### 无法连接路由器

1. 检查路由器IP地址是否正确
2. 确认用户名和密码是否正确
3. 检查路由器是否启用了SSH或HTTP管理接口
4. 确认防火墙没有阻止连接

### 无法获取设备列表

1. 某些路由器可能需要特定的命令或API
2. 检查路由器是否支持ARP命令
3. 可能需要根据路由器型号实现特定的获取方法

## 家长控制功能

详细的家长控制功能说明请参考：
- [家长控制方案设计文档](docs/家长控制方案.md)
- [家长控制使用指南](docs/家长控制使用指南.md)

### 快速开始家长控制

1. 访问家长控制页面：`http://localhost:5000/parental`
2. 注册设备并设置为"儿童设备组"
3. 创建时间规则（时长限制或时间段控制）
4. 系统自动执行规则，每分钟检查一次

## 开发计划

- [x] 家长控制功能（时间管理、设备控制）
- [ ] 支持更多路由器品牌
- [ ] 实现WiFi设置修改功能
- [ ] 添加设备限速功能
- [ ] 实现端口转发管理
- [ ] 添加防火墙规则管理
- [ ] 实现用户认证和权限管理
- [ ] 添加操作日志记录
- [ ] 支持多路由器管理
- [ ] 网站过滤（白名单/黑名单）
- [ ] 应用控制（限制特定应用）
- [ ] 学习模式（仅允许学习网站）

## 许可证

MIT License

## 贡献

欢迎提交Issue和Pull Request！

