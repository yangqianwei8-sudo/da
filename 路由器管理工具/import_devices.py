"""
批量导入设备工具
从路由器设备列表导入到家长控制系统
"""
import json
import requests
from typing import List, Dict


def parse_device_list(text: str) -> List[Dict]:
    """解析设备列表文本"""
    devices = []
    lines = text.strip().split('\n')
    
    current_device = {}
    
    for line in lines:
        line = line.strip()
        if not line or line.startswith('Wi-Fi devices') or line.startswith('Device Name') or line.startswith('--'):
            continue
        
        # 检测MAC地址（格式：xx:xx:xx:xx:xx:xx）
        if ':' in line and len(line.split(':')) == 6:
            parts = line.split()
            for part in parts:
                if ':' in part and len(part.split(':')) == 6:
                    current_device['mac'] = part.lower()
                    break
        
        # 检测IP地址
        if line.startswith('192.168.'):
            current_device['ip'] = line
        
        # 检测设备名称（如果这一行不是MAC或IP，可能是设备名）
        if 'SSID' not in line and not line.startswith('192.168.') and ':' not in line:
            if line and line != 'Online' and line != 'Offline' and 'hour' not in line and 'minute' not in line:
                if 'Details' not in line and 'Edit' not in line and 'Share' not in line and 'Access' not in line and 'Application' not in line and 'Delete' not in line:
                    current_device['hostname'] = line
        
        # 检测状态
        if 'Online' in line:
            current_device['status'] = 'online'
        elif 'Offline' in line:
            current_device['status'] = 'offline'
        
        # 如果收集到MAC和IP，保存设备
        if 'mac' in current_device and 'ip' in current_device:
            if current_device not in devices:
                devices.append(current_device.copy())
            current_device = {}
    
    return devices


def identify_device_type(hostname: str, mac: str) -> str:
    """识别设备类型"""
    hostname_lower = hostname.lower()
    
    # 手机识别
    if any(keyword in hostname_lower for keyword in ['phone', '手机', 'huawei', 'honor', 'xiaomi', 'oppo', 'vivo', 'realme', 'oneplus', 'samsung', 'iphone', 'ipad', 'al00', 'an00']):
        if 'ipad' in hostname_lower or 'tablet' in hostname_lower or '平板' in hostname_lower:
            return 'tablet'
        return 'phone'
    
    # 平板识别
    if any(keyword in hostname_lower for keyword in ['tablet', '平板', 'ipad']):
        return 'tablet'
    
    # 电脑识别
    if any(keyword in hostname_lower for keyword in ['pc', 'computer', 'laptop', 'desktop', 'windows', 'mac', 'linux', '电脑', '笔记本']):
        return 'computer'
    
    # 电视识别
    if any(keyword in hostname_lower for keyword in ['tv', 'television', '电视', '盒子', 'box']):
        return 'tv'
    
    # 根据MAC地址前缀判断（华为设备）
    mac_upper = mac.upper().replace(':', '').replace('-', '')
    if mac_upper.startswith('B25AFB') or mac_upper.startswith('D2575B') or mac_upper.startswith('BEC795'):
        return 'phone'  # 可能是手机
    
    return 'unknown'


def import_devices_to_system(devices: List[Dict], api_base: str = 'http://localhost:5000/api/parental'):
    """导入设备到系统"""
    imported = []
    failed = []
    
    for device in devices:
        try:
            # 准备设备数据
            device_data = {
                'mac': device['mac'],
                'ip': device.get('ip', ''),
                'hostname': device.get('hostname', '--'),
                'type': identify_device_type(device.get('hostname', ''), device['mac']),
                'group': 'children',  # 默认设为儿童设备
                'owner': ''  # 可以后续设置
            }
            
            # 发送API请求
            response = requests.post(
                f'{api_base}/devices',
                json=device_data,
                timeout=5
            )
            
            if response.status_code == 200:
                result = response.json()
                if result.get('success'):
                    imported.append(device_data)
                    print(f"✓ 已导入: {device_data['hostname']} ({device_data['mac']})")
                else:
                    failed.append({'device': device_data, 'error': result.get('error', '未知错误')})
                    print(f"✗ 导入失败: {device_data['hostname']} - {result.get('error')}")
            else:
                failed.append({'device': device_data, 'error': f'HTTP {response.status_code}'})
                print(f"✗ 导入失败: {device_data['hostname']} - HTTP {response.status_code}")
        
        except Exception as e:
            failed.append({'device': device, 'error': str(e)})
            print(f"✗ 导入失败: {device.get('hostname', 'unknown')} - {e}")
    
    return imported, failed


def main():
    """主函数"""
    print("=" * 60)
    print("设备批量导入工具")
    print("=" * 60)
    print()
    
    # 你提供的设备列表
    device_list_text = """Wi-Fi devices	|	Refresh	

Device Name	Port ID	Device Info	Device Status	Connection Duration	Operations

--

SSID1

b2:5a:fb:5e:3b:f3

192.168.100.29

Online

5 hours 0 minute

Details/EditShare AccessApplication

--

SSID1

d2:57:5b:c3:f5:69

192.168.100.34

Online

8 hours 18 minutes

Details/EditShare AccessApplication

--

SSID5

be:c7:95:26:07:35

192.168.100.24

Offline

--

Details/EditDeleteApplication

VTL-202101

SSID5

ee:fb:e5:4f:e6:c2

192.168.100.15

Online

9 hours 40 minutes

Details/EditShare AccessApplication

--

SSID1

fa:03:9d:59:67:86

192.168.100.25

Offline

--

Details/EditDeleteApplication

--

SSID5

96:d6:22:d2:2e:59

192.168.100.35

Offline

--

Details/EditDeleteApplication

MAO-AL00

SSID1

92:47:b3:8f:b3:96

192.168.100.14

Offline

--

Details/EditDeleteApplication

realme-GT-7-Pro-Speed

SSID1

de:8d:26:bb:86:df

192.168.100.13

Online

2 hours 15 minutes

Details/EditShare AccessApplication

AI7

SSID1

3a:ad:83:0d:23:83

192.168.100.32

Online

64 hours 50 minutes

Details/EditShare AccessApplication

--

SSID5

32:a2:74:29:da:4a

192.168.100.36

Online

6 hours 29 minutes

Details/EditShare AccessApplication

--

SSID1

16:fe:25:b4:1d:93

192.168.100.16

Offline

--

Details/EditDeleteApplication

--

SSID1

02:f1:b0:b7:93:1a

192.168.100.37

Offline

--

Details/EditDeleteApplication

--

SSID1

22:90:c2:52:59:c7

192.168.100.38

Online

0 hour 29 minutes

Details/EditShare AccessApplication

--

SSID5

bc:f1:71:65:d8:d0

192.168.100.12

Offline

--

Details/EditDeleteApplication

TET-AN50

SSID5

32:8d:0d:27:e5:a2

192.168.100.22

Online

3 hours 16 minutes

Details/EditShare AccessApplication

--

SSID1

76:0e:ef:9a:e2:62

192.168.100.40

Online

0 hour 29 minutes

Details/EditShare AccessApplication

--

SSID5

bc:f1:71:76:f4:71

192.168.100.18

Online

2 hours 10 minutes

Details/EditShare AccessApplication"""
    
    print("正在解析设备列表...")
    devices = parse_device_list(device_list_text)
    
    print(f"\n找到 {len(devices)} 个设备:\n")
    for i, device in enumerate(devices, 1):
        device_type = identify_device_type(device.get('hostname', ''), device.get('mac', ''))
        print(f"{i}. {device.get('hostname', '--')}")
        print(f"   MAC: {device.get('mac', '未知')}")
        print(f"   IP: {device.get('ip', '未知')}")
        print(f"   类型: {device_type}")
        print(f"   状态: {device.get('status', '未知')}")
        print()
    
    print("\n" + "=" * 60)
    print("开始导入设备到系统...")
    print("=" * 60)
    print()
    
    imported, failed = import_devices_to_system(devices)
    
    print("\n" + "=" * 60)
    print("导入完成")
    print("=" * 60)
    print(f"成功导入: {len(imported)} 个设备")
    print(f"导入失败: {len(failed)} 个设备")
    
    if failed:
        print("\n失败详情:")
        for item in failed:
            print(f"  - {item['device'].get('hostname', 'unknown')}: {item['error']}")
    
    print("\n提示:")
    print("1. 访问 http://localhost:5000/parental 查看已导入的设备")
    print("2. 可以为设备设置名称和所有者")
    print("3. 创建时间规则开始管理")


if __name__ == '__main__':
    try:
        main()
    except KeyboardInterrupt:
        print("\n\n已取消")
    except Exception as e:
        print(f"\n错误: {e}")
        import traceback
        traceback.print_exc()

