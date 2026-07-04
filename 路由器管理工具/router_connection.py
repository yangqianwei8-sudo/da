"""
路由器连接模块
支持多种连接方式：SSH、HTTP API等
"""
import requests
import paramiko
from netmiko import ConnectHandler
from typing import Dict, Optional, List
import json
import time


class RouterConnection:
    """路由器连接基类"""
    
    def __init__(self, ip: str, username: str, password: str, router_type: str = 'generic'):
        self.ip = ip
        self.username = username
        self.password = password
        self.router_type = router_type
        self.ssh_client = None
        self.http_session = None
        
    def connect_ssh(self) -> bool:
        """通过SSH连接路由器"""
        try:
            self.ssh_client = paramiko.SSHClient()
            self.ssh_client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
            self.ssh_client.connect(
                self.ip,
                username=self.username,
                password=self.password,
                timeout=10,
                look_for_keys=False,
                allow_agent=False
            )
            return True
        except Exception as e:
            print(f"SSH连接失败: {e}")
            return False
    
    def connect_http(self) -> bool:
        """通过HTTP连接路由器"""
        try:
            self.http_session = requests.Session()
            self.http_session.auth = (self.username, self.password)
            # 测试连接
            response = self.http_session.get(f"http://{self.ip}", timeout=10)
            return response.status_code in [200, 401]  # 401表示需要认证，但连接成功
        except Exception as e:
            print(f"HTTP连接失败: {e}")
            return False
    
    def execute_command(self, command: str) -> Optional[str]:
        """执行SSH命令"""
        if not self.ssh_client:
            if not self.connect_ssh():
                return None
        
        try:
            stdin, stdout, stderr = self.ssh_client.exec_command(command)
            output = stdout.read().decode('utf-8')
            return output
        except Exception as e:
            print(f"执行命令失败: {e}")
            return None
    
    def http_request(self, method: str, endpoint: str, data: Optional[Dict] = None) -> Optional[Dict]:
        """发送HTTP请求"""
        if not self.http_session:
            if not self.connect_http():
                return None
        
        try:
            url = f"http://{self.ip}{endpoint}"
            if method.upper() == 'GET':
                response = self.http_session.get(url, timeout=10)
            elif method.upper() == 'POST':
                response = self.http_session.post(url, json=data, timeout=10)
            elif method.upper() == 'PUT':
                response = self.http_session.put(url, json=data, timeout=10)
            else:
                return None
            
            if response.status_code == 200:
                try:
                    return response.json()
                except:
                    return {'status': 'success', 'data': response.text}
            else:
                return {'status': 'error', 'code': response.status_code, 'message': response.text}
        except Exception as e:
            print(f"HTTP请求失败: {e}")
            return None
    
    def disconnect(self):
        """断开连接"""
        if self.ssh_client:
            self.ssh_client.close()
            self.ssh_client = None
        if self.http_session:
            self.http_session.close()
            self.http_session = None


class GenericRouter(RouterConnection):
    """通用路由器实现"""
    
    def get_connected_devices(self) -> List[Dict]:
        """获取已连接设备列表"""
        devices = []
        
        # 尝试通过ARP表获取设备
        arp_output = self.execute_command("arp -a")
        if arp_output:
            lines = arp_output.strip().split('\n')
            for line in lines:
                if 'ether' in line.lower() or 'incomplete' not in line.lower():
                    parts = line.split()
                    if len(parts) >= 2:
                        ip = parts[0]
                        mac = parts[3] if len(parts) > 3 else 'unknown'
                        devices.append({
                            'ip': ip,
                            'mac': mac,
                            'hostname': parts[0] if len(parts) > 0 else 'unknown',
                            'status': 'online'
                        })
        
        # 如果SSH不可用，尝试HTTP方式
        if not devices:
            # 这里可以添加特定路由器的HTTP API调用
            pass
        
        return devices
    
    def get_wifi_info(self) -> Dict:
        """获取WiFi信息"""
        info = {
            'ssid': 'unknown',
            'password': '******',
            'channel': 0,
            'frequency': '2.4GHz',
            'security': 'WPA2',
            'enabled': True
        }
        
        # 尝试获取WiFi信息
        if self.router_type == 'tplink':
            # TP-Link特定实现
            pass
        elif self.router_type == 'huawei':
            # 华为路由器特定实现
            pass
        
        return info
    
    def restart_router(self) -> bool:
        """重启路由器"""
        result = self.execute_command("reboot")
        return result is not None
    
    def get_network_status(self) -> Dict:
        """获取网络状态"""
        status = {
            'wan_ip': 'unknown',
            'wan_status': 'disconnected',
            'lan_ip': self.ip,
            'uptime': 'unknown',
            'cpu_usage': 0,
            'memory_usage': 0
        }
        
        # 获取WAN IP
        wan_ip = self.execute_command("curl -s ifconfig.me")
        if wan_ip:
            status['wan_ip'] = wan_ip.strip()
            status['wan_status'] = 'connected'
        
        # 获取系统信息
        uptime = self.execute_command("uptime")
        if uptime:
            status['uptime'] = uptime.strip()
        
        return status


class RouterManager:
    """路由器管理器"""
    
    def __init__(self, config):
        self.config = config
        self.router = None
        self._init_router()
    
    def _init_router(self):
        """初始化路由器连接"""
        router_type = self.config.ROUTER_TYPE.lower()
        
        if router_type == 'huawei':
            # 导入华为路由器类（延迟导入避免循环依赖）
            try:
                from huawei_router import HuaweiRouter
                self.router = HuaweiRouter(
                    self.config.ROUTER_IP,
                    self.config.ROUTER_USERNAME,
                    self.config.ROUTER_PASSWORD,
                    router_type
                )
            except ImportError:
                print("警告: 无法导入华为路由器模块，使用通用路由器")
                self.router = GenericRouter(
                    self.config.ROUTER_IP,
                    self.config.ROUTER_USERNAME,
                    self.config.ROUTER_PASSWORD,
                    router_type
                )
        elif router_type == 'generic':
            self.router = GenericRouter(
                self.config.ROUTER_IP,
                self.config.ROUTER_USERNAME,
                self.config.ROUTER_PASSWORD,
                router_type
            )
        else:
            # 其他品牌暂时使用通用路由器
            self.router = GenericRouter(
                self.config.ROUTER_IP,
                self.config.ROUTER_USERNAME,
                self.config.ROUTER_PASSWORD,
                router_type
            )
    
    def test_connection(self) -> Dict:
        """测试连接"""
        ssh_ok = self.router.connect_ssh()
        http_ok = self.router.connect_http()
        
        return {
            'ssh_connected': ssh_ok,
            'http_connected': http_ok,
            'status': 'connected' if (ssh_ok or http_ok) else 'disconnected'
        }
    
    def get_devices(self) -> List[Dict]:
        """获取连接设备"""
        return self.router.get_connected_devices()
    
    def get_wifi_info(self) -> Dict:
        """获取WiFi信息"""
        return self.router.get_wifi_info()
    
    def restart(self) -> Dict:
        """重启路由器"""
        success = self.router.restart_router()
        return {'success': success, 'message': '路由器重启中...' if success else '重启失败'}
    
    def get_status(self) -> Dict:
        """获取路由器状态"""
        return self.router.get_network_status()
    
    def disconnect(self):
        """断开连接"""
        if self.router:
            self.router.disconnect()

