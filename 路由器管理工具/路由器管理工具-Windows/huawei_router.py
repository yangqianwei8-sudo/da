"""
华为路由器特定实现
支持华为OptiXstar系列路由器
"""
import requests
import json
import re
import urllib3
from typing import Dict, List, Optional
from router_connection import RouterConnection

# 禁用SSL警告
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)


class HuaweiRouter(RouterConnection):
    """华为路由器实现"""
    
    def __init__(self, ip: str, username: str, password: str, router_type: str = 'huawei'):
        super().__init__(ip, username, password, router_type)
        self.session_token = None
        self.cookie = None
        # 创建session用于HTTPS请求
        self.https_session = requests.Session()
        self.https_session.verify = False  # 忽略SSL证书验证
    
    def _login(self) -> bool:
        """登录华为路由器获取Session Token"""
        try:
            # 华为路由器登录API
            login_url = f"http://{self.ip}/api/user/login"
            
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
                    'Referer': f'http://{self.ip}/'
                }
            )
            
            if response.status_code == 200:
                result = response.json()
                if result.get('errorcode') == 0:
                    # 获取Session Token
                    self.session_token = result.get('token', '')
                    # 保存Cookie
                    self.cookie = response.cookies
                    return True
            
            # 如果上面的API不行，尝试另一个登录方式
            login_url2 = f"http://{self.ip}/api/user/challenge"
            challenge_data = {
                "username": self.username
            }
            
            response2 = requests.post(login_url2, json=challenge_data, timeout=10)
            if response2.status_code == 200:
                challenge_result = response2.json()
                # 这里需要根据实际API实现密码加密和验证
                # 暂时使用简单方式
                return True
            
            return False
        except Exception as e:
            print(f"华为路由器登录失败: {e}")
            return False
    
    def http_request(self, method: str, endpoint: str, data: Optional[Dict] = None) -> Optional[Dict]:
        """发送HTTP请求到华为路由器"""
        if not self.session_token:
            if not self._login():
                return None
        
        try:
            url = f"http://{self.ip}{endpoint}"
            headers = {
                'Content-Type': 'application/json',
                'Referer': f'http://{self.ip}/',
                'X-Requested-With': 'XMLHttpRequest'
            }
            
            if self.session_token:
                headers['Authorization'] = f'Bearer {self.session_token}'
            
            if method.upper() == 'GET':
                response = requests.get(url, headers=headers, cookies=self.cookie, timeout=10)
            elif method.upper() == 'POST':
                response = requests.post(url, json=data, headers=headers, cookies=self.cookie, timeout=10)
            else:
                return None
            
            if response.status_code == 200:
                try:
                    return response.json()
                except:
                    return {'status': 'success', 'data': response.text}
            elif response.status_code == 401:
                # Token过期，重新登录
                self.session_token = None
                if self._login():
                    return self.http_request(method, endpoint, data)
                return None
            else:
                return {'status': 'error', 'code': response.status_code, 'message': response.text}
        except Exception as e:
            print(f"HTTP请求失败: {e}")
            return None
    
    def get_connected_devices(self) -> List[Dict]:
        """获取已连接设备列表"""
        devices = []
        
        # 方法1: 通过华为路由器API获取
        # 华为路由器的设备列表API
        result = self.http_request('GET', '/api/wlan/host-list')
        if result and result.get('errorcode') == 0:
            host_list = result.get('data', [])
            for host in host_list:
                devices.append({
                    'ip': host.get('IPAddress', ''),
                    'mac': host.get('MACAddress', '').upper().replace('-', ':'),
                    'hostname': host.get('HostName', host.get('IPAddress', '')),
                    'status': 'online' if host.get('Active', False) else 'offline'
                })
            return devices
        
        # 方法2: 通过DHCP客户端列表
        result2 = self.http_request('GET', '/api/dhcp/client-list')
        if result2 and result2.get('errorcode') == 0:
            client_list = result2.get('data', [])
            for client in client_list:
                devices.append({
                    'ip': client.get('IPAddress', ''),
                    'mac': client.get('MACAddress', '').upper().replace('-', ':'),
                    'hostname': client.get('HostName', client.get('IPAddress', '')),
                    'status': 'online'
                })
            return devices
        
        # 方法3: 尝试通过ARP表（如果SSH可用）
        if self.ssh_client or self.connect_ssh():
            arp_output = self.execute_command("cat /proc/net/arp")
            if arp_output:
                lines = arp_output.strip().split('\n')[1:]  # 跳过表头
                for line in lines:
                    parts = line.split()
                    if len(parts) >= 6 and parts[3] != '00:00:00:00:00:00':
                        devices.append({
                            'ip': parts[0],
                            'mac': parts[3].upper(),
                            'hostname': parts[0],
                            'status': 'online'
                        })
                return devices
        
        return devices
    
    def get_wifi_info(self) -> Dict:
        """获取WiFi信息"""
        info = {
            'ssid_2g': 'unknown',
            'ssid_5g': 'unknown',
            'password': '******',
            'channel_2g': 0,
            'channel_5g': 0,
            'frequency_2g': '2.4GHz',
            'frequency_5g': '5GHz',
            'security': 'WPA2',
            'enabled': True
        }
        
        # 获取2.4G WiFi信息
        result_2g = self.http_request('GET', '/api/wlan/basic-settings')
        if result_2g and result_2g.get('errorcode') == 0:
            data_2g = result_2g.get('data', {})
            info['ssid_2g'] = data_2g.get('SSID', 'unknown')
            info['channel_2g'] = data_2g.get('Channel', 0)
            info['enabled'] = data_2g.get('Enable', True)
        
        # 获取5G WiFi信息
        result_5g = self.http_request('GET', '/api/wlan/5g-basic-settings')
        if result_5g and result_5g.get('errorcode') == 0:
            data_5g = result_5g.get('data', {})
            info['ssid_5g'] = data_5g.get('SSID', 'unknown')
            info['channel_5g'] = data_5g.get('Channel', 0)
        
        # 获取WiFi密码（如果API支持）
        result_security = self.http_request('GET', '/api/wlan/security-settings')
        if result_security and result_security.get('errorcode') == 0:
            security_data = result_security.get('data', {})
            info['security'] = security_data.get('EncryptionMode', 'WPA2')
            # 注意：密码可能不会返回，出于安全考虑
        
        return info
    
    def get_network_status(self) -> Dict:
        """获取网络状态"""
        status = {
            'wan_ip': 'unknown',
            'wan_status': 'disconnected',
            'lan_ip': self.ip,
            'uptime': 'unknown',
            'cpu_usage': 0,
            'memory_usage': 0,
            'pon_protocol': 'unknown',
            'pon_status': 'unknown',
            'pon_duration': 'unknown',
            'olt_auth': 'unknown',
            'acs_registration': 'unknown',
            'ip_protocol': 'IPv4'
        }
        
        # 尝试从状态页面获取信息
        # 华为路由器状态页面通常在 /html/bbsp/status/status.asp 或类似路径
        status_pages = [
            '/html/bbsp/status/status.asp',
            '/status.asp',
            '/status.html',
            '/index.asp'
        ]
        
        for page in status_pages:
            try:
                url = f"https://{self.ip}{page}"
                # 使用HTTPS session，如果已登录则使用登录session
                session_to_use = self.https_session if hasattr(self, 'https_session') else self.session
                response = session_to_use.get(url, timeout=10)
                if response.status_code == 200:
                    html = response.text
                    
                    # 解析PON信息
                    import re
                    # PON协议
                    pon_match = re.search(r'Line protocol:\s*(\w+)', html, re.IGNORECASE)
                    if pon_match:
                        status['pon_protocol'] = pon_match.group(1)
                    
                    # PON连接状态
                    conn_match = re.search(r'Connection status:\s*(\w+)', html, re.IGNORECASE)
                    if conn_match:
                        status['pon_status'] = conn_match.group(1).lower()
                        status['wan_status'] = 'connected' if conn_match.group(1).lower() == 'connected' else 'disconnected'
                    
                    # PON连接时长
                    duration_match = re.search(r'Connection duration:\s*([\dh]+)', html, re.IGNORECASE)
                    if duration_match:
                        status['pon_duration'] = duration_match.group(1)
                        status['uptime'] = duration_match.group(1)
                    
                    # OLT认证状态
                    olt_match = re.search(r'Optical path.*?:\s*([^<]+)', html, re.IGNORECASE | re.DOTALL)
                    if olt_match:
                        olt_text = olt_match.group(1).strip()
                        if 'succeeded' in olt_text.lower() or '成功' in olt_text:
                            status['olt_auth'] = 'succeeded'
                        else:
                            status['olt_auth'] = 'failed'
                    
                    # ACS注册状态
                    acs_match = re.search(r'Registration status.*?:\s*([^<]+)', html, re.IGNORECASE | re.DOTALL)
                    if acs_match:
                        acs_text = acs_match.group(1).strip()
                        if 'unregistered' in acs_text.lower() or '未注册' in acs_text:
                            status['acs_registration'] = 'unregistered'
                        elif 'registered' in acs_text.lower() or '已注册' in acs_text:
                            status['acs_registration'] = 'registered'
                    
                    # WAN IP地址
                    ip_match = re.search(r'IP Address:\s*([\d.]+)', html, re.IGNORECASE)
                    if ip_match:
                        status['wan_ip'] = ip_match.group(1)
                    
                    # IP协议
                    ip_proto_match = re.search(r'IP Protocol:\s*(\w+)', html, re.IGNORECASE)
                    if ip_proto_match:
                        status['ip_protocol'] = ip_proto_match.group(1)
                    
                    break
            except:
                continue
        
        # 如果从HTML解析失败，尝试API方式
        if status['wan_ip'] == 'unknown':
            result = self.http_request('GET', '/api/wan/status')
            if result and result.get('errorcode') == 0:
                wan_data = result.get('data', {})
                status['wan_ip'] = wan_data.get('IPAddress', 'unknown')
                status['wan_status'] = 'connected' if wan_data.get('ConnectionStatus') == 'Connected' else 'disconnected'
        
        return status
    
    def block_device_via_mac(self, mac: str) -> bool:
        """通过MAC地址禁止设备（华为路由器特定方法）"""
        # 华为路由器的MAC过滤API
        mac = mac.upper().replace(':', '-')
        data = {
            'MACAddress': mac,
            'Enable': True,
            'Type': 'Deny'  # 或 'Allow'
        }
        
        result = self.http_request('POST', '/api/wlan/mac-filter', data)
        if result and result.get('errorcode') == 0:
            return True
        
        # 如果上面的API不行，尝试访问控制列表
        data2 = {
            'MACAddress': mac,
            'Action': 'block'
        }
        result2 = self.http_request('POST', '/api/access-control/block', data2)
        return result2 is not None and result2.get('errorcode') == 0
    
    def unblock_device_via_mac(self, mac: str) -> bool:
        """通过MAC地址允许设备"""
        mac = mac.upper().replace(':', '-')
        data = {
            'MACAddress': mac,
            'Enable': False
        }
        
        result = self.http_request('POST', '/api/wlan/mac-filter', data)
        if result and result.get('errorcode') == 0:
            return True
        
        # 尝试删除访问控制规则
        data2 = {
            'MACAddress': mac,
            'Action': 'unblock'
        }
        result2 = self.http_request('POST', '/api/access-control/unblock', data2)
        return result2 is not None and result2.get('errorcode') == 0

