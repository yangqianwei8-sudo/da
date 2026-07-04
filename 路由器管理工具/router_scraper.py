"""
路由器页面读取工具
用于从华为路由器管理界面提取设备信息
可以在Windows上运行
"""
import requests
import re
from typing import List, Dict
from bs4 import BeautifulSoup
import urllib3

# 禁用SSL警告
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)


class RouterScraper:
    """路由器页面抓取工具"""
    
    def __init__(self, ip: str, username: str, password: str):
        self.ip = ip
        self.username = username
        self.password = password
        self.session = requests.Session()
        self.session.verify = False  # 忽略SSL证书验证
    
    def login(self) -> bool:
        """登录路由器"""
        try:
            # 尝试访问登录页面
            login_url = f"https://{self.ip}/index.asp"
            response = self.session.get(login_url, timeout=10)
            
            # 华为路由器通常使用表单登录
            # 尝试POST登录
            login_data = {
                'UserName': self.username,
                'Password': self.password
            }
            
            # 尝试不同的登录端点
            login_endpoints = [
                '/login.cgi',
                '/userLogin.asp',
                '/login.asp',
                '/',
                '/index.asp'
            ]
            
            for endpoint in login_endpoints:
                try:
                    url = f"https://{self.ip}{endpoint}"
                    if endpoint in ['/', '/index.asp']:
                        # GET请求
                        resp = self.session.get(url, timeout=10)
                    else:
                        # POST请求
                        resp = self.session.post(url, data=login_data, timeout=10)
                    
                    if resp.status_code == 200:
                        # 检查是否登录成功（通常会有重定向或特定内容）
                        if 'logout' in resp.text.lower() or '退出' in resp.text:
                            return True
                except:
                    continue
            
            # 如果上面的方法都不行，尝试基本认证
            self.session.auth = (self.username, self.password)
            resp = self.session.get(login_url, timeout=10)
            if resp.status_code == 200:
                return True
            
            return False
        except Exception as e:
            print(f"登录失败: {e}")
            return False
    
    def get_devices_from_page(self, html: str) -> List[Dict]:
        """从HTML页面提取设备信息"""
        devices = []
        
        try:
            soup = BeautifulSoup(html, 'html.parser')
            
            # 方法1: 查找表格中的设备信息
            tables = soup.find_all('table')
            for table in tables:
                rows = table.find_all('tr')
                for row in rows:
                    cells = row.find_all(['td', 'th'])
                    if len(cells) >= 3:
                        # 尝试提取MAC地址、IP地址等信息
                        text = ' '.join([cell.get_text().strip() for cell in cells])
                        
                        # 查找MAC地址模式
                        mac_pattern = r'([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})'
                        mac_match = re.search(mac_pattern, text)
                        
                        # 查找IP地址模式
                        ip_pattern = r'\b(?:[0-9]{1,3}\.){3}[0-9]{1,3}\b'
                        ip_match = re.search(ip_pattern, text)
                        
                        if mac_match or ip_match:
                            device = {
                                'mac': mac_match.group(0) if mac_match else '',
                                'ip': ip_match.group(0) if ip_match else '',
                                'hostname': text.split()[0] if text.split() else 'unknown',
                                'status': 'online'
                            }
                            devices.append(device)
            
            # 方法2: 查找JavaScript中的设备数据
            scripts = soup.find_all('script')
            for script in scripts:
                if script.string:
                    # 查找设备列表的JavaScript变量
                    # 华为路由器通常将设备信息存储在JS变量中
                    device_data_patterns = [
                        r'deviceList\s*=\s*\[(.*?)\]',
                        r'hostList\s*=\s*\[(.*?)\]',
                        r'clientList\s*=\s*\[(.*?)\]',
                    ]
                    
                    for pattern in device_data_patterns:
                        matches = re.findall(pattern, script.string, re.DOTALL)
                        for match in matches:
                            # 尝试解析JSON
                            try:
                                import json
                                # 清理数据
                                data_str = '[' + match + ']'
                                data = json.loads(data_str)
                                for item in data:
                                    if isinstance(item, dict):
                                        devices.append({
                                            'mac': item.get('mac', item.get('MAC', '')),
                                            'ip': item.get('ip', item.get('IP', '')),
                                            'hostname': item.get('name', item.get('hostname', '')),
                                            'status': 'online'
                                        })
                            except:
                                pass
            
            # 方法3: 直接搜索MAC和IP地址
            text = soup.get_text()
            mac_pattern = r'([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})'
            ip_pattern = r'\b(?:[0-9]{1,3}\.){3}[0-9]{1,3}\b'
            
            macs = re.findall(mac_pattern, text)
            ips = re.findall(ip_pattern, text)
            
            # 组合MAC和IP（简单匹配）
            for i, mac in enumerate(macs[:10]):  # 限制数量
                mac_str = '-'.join(mac[:5]) + '-' + mac[5]
                ip_str = ips[i] if i < len(ips) else ''
                devices.append({
                    'mac': mac_str,
                    'ip': ip_str,
                    'hostname': f'设备{i+1}',
                    'status': 'online'
                })
        
        except Exception as e:
            print(f"解析页面失败: {e}")
        
        # 去重
        seen = set()
        unique_devices = []
        for device in devices:
            mac = device.get('mac', '').upper()
            if mac and mac not in seen:
                seen.add(mac)
                unique_devices.append(device)
        
        return unique_devices
    
    def scrape_devices(self) -> List[Dict]:
        """抓取设备列表"""
        if not self.login():
            print("登录失败，无法访问路由器")
            return []
        
        try:
            # 尝试访问设备列表页面
            device_pages = [
                '/html/bbsp/userdevinfo/userdevinfo.asp',
                '/html/bbsp/userdevinfo/userdevinfo.html',
                '/userdevinfo.asp',
                '/dhcpclients.asp',
                '/dhcp.html',
                '/index.asp'
            ]
            
            all_devices = []
            
            for page in device_pages:
                try:
                    url = f"https://{self.ip}{page}"
                    response = self.session.get(url, timeout=10)
                    
                    if response.status_code == 200:
                        devices = self.get_devices_from_page(response.text)
                        if devices:
                            all_devices.extend(devices)
                            print(f"从 {page} 找到 {len(devices)} 个设备")
                except:
                    continue
            
            return all_devices
        
        except Exception as e:
            print(f"抓取设备失败: {e}")
            return []


def main():
    """主函数"""
    print("=" * 50)
    print("华为路由器设备信息提取工具")
    print("=" * 50)
    print()
    
    # 配置信息
    router_ip = "192.168.100.1"
    username = "root"
    password = "dzgqgZS6"
    
    print(f"路由器IP: {router_ip}")
    print(f"用户名: {username}")
    print()
    
    scraper = RouterScraper(router_ip, username, password)
    
    print("正在连接路由器...")
    devices = scraper.scrape_devices()
    
    if devices:
        print(f"\n找到 {len(devices)} 个设备:\n")
        for i, device in enumerate(devices, 1):
            print(f"设备 {i}:")
            print(f"  MAC地址: {device.get('mac', '未知')}")
            print(f"  IP地址: {device.get('ip', '未知')}")
            print(f"  主机名: {device.get('hostname', '未知')}")
            print()
        
        # 生成JSON格式
        import json
        print("\nJSON格式:")
        print(json.dumps(devices, ensure_ascii=False, indent=2))
    else:
        print("\n未找到设备，请检查:")
        print("1. 路由器IP地址是否正确")
        print("2. 用户名和密码是否正确")
        print("3. 是否在浏览器中能正常访问路由器管理界面")
        print("\n提示: 可以在浏览器中打开路由器管理界面，")
        print("然后手动复制设备信息到家长控制系统中。")


if __name__ == '__main__':
    try:
        main()
    except KeyboardInterrupt:
        print("\n\n已取消")
    except Exception as e:
        print(f"\n错误: {e}")

