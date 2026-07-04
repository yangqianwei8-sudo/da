# 局域网设备MAC地址查找方法

本文档介绍在局域网中查找终端设备物理地址（MAC地址）的多种方法。

## 目录
1. [命令行方法](#1-命令行方法)
2. [路由器管理界面](#2-路由器管理界面)
3. [Python编程实现](#3-python编程实现)
4. [网络扫描工具](#4-网络扫描工具)
5. [设备端查询](#5-设备端查询)

---

## 1. 命令行方法

### 1.1 使用ARP命令（Linux/macOS）

ARP（Address Resolution Protocol）表记录了IP地址与MAC地址的映射关系。

#### 查看ARP表
```bash
# Linux/macOS
arp -a

# 或者
arp -n

# 示例输出：
# ? (192.168.1.1) at aa:bb:cc:dd:ee:ff [ether] on eth0
# ? (192.168.1.100) at 11:22:33:44:55:66 [ether] on eth0
```

#### 查看系统ARP表（Linux）
```bash
# 直接查看系统ARP表文件
cat /proc/net/arp

# 输出格式：
# IP address       HW type     Flags       HW address            Mask     Device
# 192.168.1.1      0x1         0x2         aa:bb:cc:dd:ee:ff     *        eth0
# 192.168.1.100    0x1         0x2         11:22:33:44:55:66     *        eth0
```

#### Windows系统
```bash
# Windows查看ARP表
arp -a

# 输出格式：
# 接口: 192.168.1.10 --- 0x2
#   Internet 地址         物理地址              类型
#   192.168.1.1           aa-bb-cc-dd-ee-ff     动态
#   192.168.1.100         11-22-33-44-55-66     动态
```

### 1.2 使用ip命令（Linux）

```bash
# 查看邻居表（ARP表）
ip neigh show

# 或者
ip neighbor

# 输出示例：
# 192.168.1.1 dev eth0 lladdr aa:bb:cc:dd:ee:ff REACHABLE
# 192.168.1.100 dev eth0 lladdr 11:22:33:44:55:66 STALE
```

### 1.3 通过路由器SSH查询

如果可以通过SSH连接到路由器，可以直接在路由器上执行命令：

```bash
# SSH连接到路由器后执行
ssh admin@192.168.1.1

# 查看ARP表
cat /proc/net/arp

# 或者使用路由器特定命令
# 华为路由器
cat /proc/net/arp | grep -v "00:00:00:00:00:00"

# TP-Link路由器
cat /proc/net/arp
```

### 1.4 查询DHCP租约信息

```bash
# 如果路由器支持SSH，可以查看DHCP租约
cat /var/lib/dhcp/dhcpd.leases

# 或者
cat /tmp/dhcp.leases

# 输出包含设备的MAC地址和IP地址映射
```

---

## 2. 路由器管理界面

### 2.1 通过Web界面查看

大多数路由器都提供Web管理界面，可以查看连接的设备：

1. **访问路由器管理界面**
   - 通常地址：`http://192.168.1.1` 或 `http://192.168.0.1`
   - 输入管理员账号密码登录

2. **查找设备列表**
   - 常见位置：
     - "设备管理" / "已连接设备"
     - "DHCP客户端列表"
     - "无线客户端列表"
     - "网络地图"
     - "LAN设置" → "DHCP客户端列表"

3. **查看设备信息**
   - 设备名称/主机名
   - IP地址
   - MAC地址（物理地址）
   - 连接状态

### 2.2 不同品牌路由器位置

#### 华为路由器
- 路径：`设备管理` → `已连接设备`
- 或：`网络设置` → `DHCP客户端列表`

#### TP-Link路由器
- 路径：`DHCP` → `DHCP客户端列表`
- 或：`无线设置` → `无线主机状态`

#### 小米路由器
- 路径：`设备管理` → `已连接设备`

#### 华硕路由器
- 路径：`网络地图` → `客户端列表`

---

## 3. Python编程实现

### 3.1 使用ARP表查询（本地）

```python
import subprocess
import re
import platform

def get_arp_table():
    """获取ARP表中的设备信息"""
    devices = []
    
    try:
        if platform.system() == "Windows":
            # Windows系统
            result = subprocess.run(['arp', '-a'], 
                                  capture_output=True, 
                                  text=True, 
                                  encoding='gbk')
            output = result.stdout
            
            # 解析Windows ARP输出
            pattern = r'(\d+\.\d+\.\d+\.\d+)\s+([0-9a-fA-F-]{17})\s+(\w+)'
            matches = re.findall(pattern, output)
            
            for match in matches:
                ip, mac, mac_type = match
                if mac_type.lower() == 'dynamic' or mac_type.lower() == 'static':
                    devices.append({
                        'ip': ip,
                        'mac': mac.replace('-', ':').upper(),
                        'type': mac_type
                    })
        else:
            # Linux/macOS系统
            result = subprocess.run(['arp', '-a'], 
                                  capture_output=True, 
                                  text=True)
            output = result.stdout
            
            # 解析Linux/macOS ARP输出
            pattern = r'\((\d+\.\d+\.\d+\.\d+)\)\s+at\s+([0-9a-fA-F:]{17})'
            matches = re.findall(pattern, output)
            
            for match in matches:
                ip, mac = match
                devices.append({
                    'ip': ip,
                    'mac': mac.upper(),
                    'type': 'dynamic'
                })
    except Exception as e:
        print(f"获取ARP表失败: {e}")
    
    return devices

# 使用示例
if __name__ == "__main__":
    devices = get_arp_table()
    for device in devices:
        print(f"IP: {device['ip']}, MAC: {device['mac']}")
```

### 3.2 通过路由器API查询（华为路由器）

```python
import requests
import json

class RouterDeviceScanner:
    """路由器设备扫描器"""
    
    def __init__(self, router_ip, username, password):
        self.router_ip = router_ip
        self.username = username
        self.password = password
        self.session_token = None
        self.cookie = None
    
    def login(self):
        """登录路由器"""
        login_url = f"http://{self.router_ip}/api/user/login"
        login_data = {
            "UserName": self.username,
            "Password": self.password
        }
        
        response = requests.post(
            login_url,
            json=login_data,
            timeout=10,
            headers={
                'Content-Type': 'application/json',
                'Referer': f'http://{self.router_ip}/'
            }
        )
        
        if response.status_code == 200:
            result = response.json()
            if result.get('errorcode') == 0:
                self.session_token = result.get('token', '')
                self.cookie = response.cookies
                return True
        return False
    
    def get_devices_via_api(self):
        """通过路由器API获取设备列表"""
        if not self.session_token:
            if not self.login():
                return []
        
        devices = []
        
        # 方法1: 通过WLAN主机列表API
        url = f"http://{self.router_ip}/api/wlan/host-list"
        headers = {
            'Content-Type': 'application/json',
            'Referer': f'http://{self.router_ip}/',
            'Authorization': f'Bearer {self.session_token}'
        }
        
        response = requests.get(url, headers=headers, cookies=self.cookie, timeout=10)
        if response.status_code == 200:
            result = response.json()
            if result.get('errorcode') == 0:
                host_list = result.get('data', [])
                for host in host_list:
                    devices.append({
                        'ip': host.get('IPAddress', ''),
                        'mac': host.get('MACAddress', '').upper().replace('-', ':'),
                        'hostname': host.get('HostName', ''),
                        'status': 'online' if host.get('Active', False) else 'offline'
                    })
                return devices
        
        # 方法2: 通过DHCP客户端列表
        url2 = f"http://{self.router_ip}/api/dhcp/client-list"
        response2 = requests.get(url2, headers=headers, cookies=self.cookie, timeout=10)
        if response2.status_code == 200:
            result2 = response2.json()
            if result2.get('errorcode') == 0:
                client_list = result2.get('data', [])
                for client in client_list:
                    devices.append({
                        'ip': client.get('IPAddress', ''),
                        'mac': client.get('MACAddress', '').upper().replace('-', ':'),
                        'hostname': client.get('HostName', ''),
                        'status': 'online'
                    })
        
        return devices

# 使用示例
if __name__ == "__main__":
    scanner = RouterDeviceScanner('192.168.1.1', 'admin', 'password')
    devices = scanner.get_devices_via_api()
    for device in devices:
        print(f"设备: {device['hostname']}")
        print(f"  IP: {device['ip']}")
        print(f"  MAC: {device['mac']}")
        print(f"  状态: {device['status']}")
        print()
```

### 3.3 使用项目中的现有代码

项目中已经实现了设备扫描功能，可以直接使用：

```python
from router_connection import RouterManager
from config import Config

# 初始化配置
config = Config()
config.ROUTER_IP = '192.168.1.1'
config.ROUTER_USERNAME = 'admin'
config.ROUTER_PASSWORD = 'password'
config.ROUTER_TYPE = 'huawei'  # 或 'generic'

# 创建路由器管理器
router_manager = RouterManager(config)

# 测试连接
connection_status = router_manager.test_connection()
print(f"连接状态: {connection_status}")

# 获取设备列表
devices = router_manager.get_devices()

# 打印设备信息
for device in devices:
    print(f"IP: {device.get('ip')}, MAC: {device.get('mac')}, 主机名: {device.get('hostname')}")
```

### 3.4 网络扫描（主动扫描）

```python
import subprocess
import ipaddress
import re
from concurrent.futures import ThreadPoolExecutor

def ping_host(ip):
    """Ping主机检查是否在线"""
    try:
        result = subprocess.run(
            ['ping', '-c', '1', '-W', '1', str(ip)],
            capture_output=True,
            timeout=2
        )
        return result.returncode == 0
    except:
        return False

def get_mac_from_arp(ip):
    """从ARP表获取MAC地址"""
    try:
        result = subprocess.run(['arp', '-n', str(ip)], 
                              capture_output=True, 
                              text=True)
        output = result.stdout
        
        # 查找MAC地址
        pattern = r'([0-9a-fA-F]{2}[:-]){5}[0-9a-fA-F]{2}'
        match = re.search(pattern, output)
        if match:
            return match.group(0).replace('-', ':').upper()
    except:
        pass
    return None

def scan_network(network_cidr):
    """扫描局域网获取设备MAC地址"""
    network = ipaddress.ip_network(network_cidr, strict=False)
    devices = []
    
    # 使用线程池并发ping
    with ThreadPoolExecutor(max_workers=50) as executor:
        futures = {executor.submit(ping_host, ip): ip for ip in network.hosts()}
        
        for future in futures:
            ip = futures[future]
            if future.result():  # 如果ping通
                mac = get_mac_from_arp(ip)
                if mac:
                    devices.append({
                        'ip': str(ip),
                        'mac': mac
                    })
    
    return devices

# 使用示例
if __name__ == "__main__":
    # 扫描192.168.1.0/24网段
    devices = scan_network('192.168.1.0/24')
    for device in devices:
        print(f"IP: {device['ip']}, MAC: {device['mac']}")
```

---

## 4. 网络扫描工具

### 4.1 nmap（推荐）

nmap是一个强大的网络扫描工具，可以扫描局域网并获取MAC地址。

```bash
# 安装nmap
# Ubuntu/Debian
sudo apt-get install nmap

# macOS
brew install nmap

# 扫描局域网并显示MAC地址
sudo nmap -sn 192.168.1.0/24

# 更详细的扫描（包括MAC地址）
sudo nmap -sn --script targets-ipv6-multicast-* 192.168.1.0/24

# 扫描并显示详细信息
sudo nmap -sn -PR 192.168.1.0/24
```

### 4.2 arp-scan

专门用于扫描局域网MAC地址的工具。

```bash
# 安装arp-scan
# Ubuntu/Debian
sudo apt-get install arp-scan

# macOS
brew install arp-scan

# 扫描局域网
sudo arp-scan --local

# 扫描指定网段
sudo arp-scan 192.168.1.0/24

# 显示详细信息
sudo arp-scan -l --interface eth0
```

### 4.3 Angry IP Scanner

图形界面的网络扫描工具，支持Windows、Linux、macOS。

- 下载地址：https://angryip.org/
- 功能：扫描局域网，显示IP、MAC地址、主机名等信息

### 4.4 Advanced IP Scanner（Windows）

Windows平台的图形界面扫描工具。

- 下载地址：https://www.advanced-ip-scanner.com/
- 功能：快速扫描局域网设备，显示MAC地址

---

## 5. 设备端查询

### 5.1 Windows设备

```bash
# 查看本机MAC地址
ipconfig /all

# 或者
getmac /v

# 查看网络适配器详细信息
netsh interface show interface
```

### 5.2 Linux/macOS设备

```bash
# 查看本机MAC地址
ifconfig

# 或者
ip link show

# 查看特定网卡MAC地址
ifconfig eth0 | grep ether
# 或
ip link show eth0 | grep link/ether
```

### 5.3 Android设备

1. **设置** → **关于手机** → **状态信息** → **Wi-Fi MAC地址**
2. **设置** → **WLAN** → **高级设置** → **MAC地址**

### 5.4 iOS设备

1. **设置** → **通用** → **关于本机** → **Wi-Fi地址**

---

## 6. 最佳实践建议

### 6.1 推荐方法

1. **路由器管理界面**（最简单）
   - 适合：普通用户，不需要技术知识
   - 优点：图形界面，信息完整
   - 缺点：需要登录路由器

2. **ARP命令**（快速）
   - 适合：技术人员，需要快速查看
   - 优点：命令简单，速度快
   - 缺点：只能看到最近通信的设备

3. **路由器API**（自动化）
   - 适合：开发人员，需要集成到程序中
   - 优点：可以自动化，信息准确
   - 缺点：需要了解路由器API

4. **网络扫描工具**（全面）
   - 适合：需要发现所有设备
   - 优点：可以发现所有在线设备
   - 缺点：需要root权限，可能较慢

### 6.2 注意事项

1. **权限要求**
   - 某些方法需要管理员/root权限
   - ARP表查询通常不需要特殊权限
   - 网络扫描通常需要root权限

2. **设备状态**
   - ARP表只显示最近通信的设备
   - 如果设备长时间不通信，可能不在ARP表中
   - 建议使用路由器管理界面查看所有已连接设备

3. **MAC地址格式**
   - 不同系统可能使用不同分隔符（`:` 或 `-`）
   - 统一转换为标准格式：`AA:BB:CC:DD:EE:FF`

4. **隐私保护**
   - MAC地址是设备的唯一标识
   - 某些设备（如iOS 14+）使用随机MAC地址
   - 随机MAC地址会定期变化

---

## 7. 常见问题

### Q1: ARP表中看不到某些设备？

**A:** ARP表只记录最近通信的设备。如果设备长时间不通信，可能不在ARP表中。建议：
- 使用路由器管理界面查看所有已连接设备
- 使用网络扫描工具主动扫描
- 让设备发送一些网络流量（如ping）

### Q2: 如何获取离线设备的MAC地址？

**A:** 如果设备已连接过网络，可以：
- 查看路由器DHCP租约历史
- 查看路由器日志
- 在设备端直接查看MAC地址

### Q3: MAC地址格式不一致怎么办？

**A:** 统一转换格式：
```python
def normalize_mac(mac):
    """统一MAC地址格式为 AA:BB:CC:DD:EE:FF"""
    # 移除所有分隔符
    mac = re.sub(r'[:-]', '', mac)
    # 转换为大写
    mac = mac.upper()
    # 添加冒号分隔符
    return ':'.join([mac[i:i+2] for i in range(0, 12, 2)])
```

### Q4: 如何识别设备类型？

**A:** 可以通过以下方式：
- MAC地址前缀（OUI - Organizationally Unique Identifier）
- 主机名
- 设备厂商信息
- 使用项目中的`DeviceManager.identify_device_type()`方法

---

## 8. 参考资料

- [ARP协议说明](https://en.wikipedia.org/wiki/Address_Resolution_Protocol)
- [MAC地址格式](https://en.wikipedia.org/wiki/MAC_address)
- [nmap文档](https://nmap.org/book/man.html)
- [项目代码：router_connection.py](../router_connection.py)
- [项目代码：huawei_router.py](../huawei_router.py)

