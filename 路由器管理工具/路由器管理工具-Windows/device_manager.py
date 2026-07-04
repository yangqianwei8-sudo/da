"""
设备管理模块
负责设备识别、分类、状态管理
"""
import json
import os
from typing import Dict, List, Optional
from datetime import datetime, timedelta
import re


class DeviceManager:
    """设备管理器"""
    
    # MAC地址前缀识别设备类型
    DEVICE_TYPE_PREFIXES = {
        'phone': [
            '00:1e:c2',  # iPhone
            '00:23:12',  # iPhone
            '00:25:00',  # iPhone
            'ac:de:48',  # iPhone
            'f0:db:e2',  # iPhone
            '00:1b:63',  # Android
            '00:1e:3d',  # Android
            '00:21:6a',  # Android
            '00:26:bb',  # Android
        ],
        'tablet': [
            '00:23:6c',  # iPad
            '00:25:4b',  # iPad
            'ac:de:48',  # iPad
            'f0:db:e2',  # iPad
        ],
        'tv': [
            '00:1e:3d',  # Smart TV
            '00:26:bb',  # Smart TV
        ],
        'computer': [
            '00:1c:42',  # Mac
            '00:23:12',  # Mac
            '00:25:00',  # Mac
        ]
    }
    
    def __init__(self, data_dir: str = './data'):
        self.data_dir = data_dir
        self.devices_file = os.path.join(data_dir, 'devices.json')
        self.usage_file = os.path.join(data_dir, 'usage.json')
        os.makedirs(data_dir, exist_ok=True)
        self.devices = self._load_devices()
        self.usage = self._load_usage()
    
    def _load_devices(self) -> Dict:
        """加载设备信息"""
        if os.path.exists(self.devices_file):
            try:
                with open(self.devices_file, 'r', encoding='utf-8') as f:
                    return json.load(f)
            except:
                return {}
        return {}
    
    def _save_devices(self):
        """保存设备信息"""
        with open(self.devices_file, 'w', encoding='utf-8') as f:
            json.dump(self.devices, f, ensure_ascii=False, indent=2)
    
    def _load_usage(self) -> Dict:
        """加载使用记录"""
        if os.path.exists(self.usage_file):
            try:
                with open(self.usage_file, 'r', encoding='utf-8') as f:
                    return json.load(f)
            except:
                return {}
        return {}
    
    def _save_usage(self):
        """保存使用记录"""
        with open(self.usage_file, 'w', encoding='utf-8') as f:
            json.dump(self.usage, f, ensure_ascii=False, indent=2)
    
    def identify_device_type(self, mac: str, hostname: str = '') -> str:
        """识别设备类型"""
        mac_upper = mac.upper()
        hostname_lower = hostname.lower()
        
        # 通过MAC地址前缀识别
        for device_type, prefixes in self.DEVICE_TYPE_PREFIXES.items():
            for prefix in prefixes:
                if mac_upper.startswith(prefix.upper()):
                    return device_type
        
        # 通过主机名识别
        if any(keyword in hostname_lower for keyword in ['iphone', 'android', 'phone', '手机']):
            return 'phone'
        elif any(keyword in hostname_lower for keyword in ['ipad', 'tablet', '平板']):
            return 'tablet'
        elif any(keyword in hostname_lower for keyword in ['tv', 'television', '电视', '小米盒子']):
            return 'tv'
        elif any(keyword in hostname_lower for keyword in ['pc', 'computer', 'mac', 'windows', 'linux', '电脑']):
            return 'computer'
        
        # 默认返回unknown
        return 'unknown'
    
    def register_device(self, mac: str, ip: str, hostname: str = '', 
                       name: str = '', device_type: str = '', 
                       group: str = 'children', owner: str = '') -> Dict:
        """注册设备"""
        mac = mac.lower()
        
        # 如果设备已存在，更新信息
        if mac in self.devices:
            device = self.devices[mac]
            device['ip'] = ip
            device['hostname'] = hostname or device.get('hostname', '')
            device['last_seen'] = datetime.now().isoformat()
            if name:
                device['name'] = name
            if device_type:
                device['type'] = device_type
            if group:
                device['group'] = group
            if owner:
                device['owner'] = owner
        else:
            # 新设备
            if not device_type:
                device_type = self.identify_device_type(mac, hostname)
            
            device = {
                'mac': mac,
                'ip': ip,
                'hostname': hostname,
                'name': name or hostname or f'设备-{mac[-5:]}',
                'type': device_type,
                'group': group,
                'owner': owner,
                'enabled': True,
                'blocked': False,
                'created_at': datetime.now().isoformat(),
                'last_seen': datetime.now().isoformat()
            }
            self.devices[mac] = device
        
        self._save_devices()
        return device
    
    def update_device(self, mac: str, **kwargs) -> Optional[Dict]:
        """更新设备信息"""
        mac = mac.lower()
        if mac not in self.devices:
            return None
        
        for key, value in kwargs.items():
            if value is not None:
                self.devices[mac][key] = value
        
        self.devices[mac]['updated_at'] = datetime.now().isoformat()
        self._save_devices()
        return self.devices[mac]
    
    def get_device(self, mac: str) -> Optional[Dict]:
        """获取设备信息"""
        return self.devices.get(mac.lower())
    
    def get_all_devices(self) -> List[Dict]:
        """获取所有设备"""
        return list(self.devices.values())
    
    def get_children_devices(self) -> List[Dict]:
        """获取儿童设备"""
        return [d for d in self.devices.values() if d.get('group') == 'children']
    
    def block_device(self, mac: str) -> bool:
        """禁止设备访问"""
        return self.update_device(mac, blocked=True) is not None
    
    def unblock_device(self, mac: str) -> bool:
        """允许设备访问"""
        return self.update_device(mac, blocked=False) is not None
    
    def record_usage(self, mac: str, duration_seconds: int):
        """记录设备使用时长"""
        mac = mac.lower()
        today = datetime.now().strftime('%Y-%m-%d')
        
        if today not in self.usage:
            self.usage[today] = {}
        
        if mac not in self.usage[today]:
            self.usage[today][mac] = {
                'total_seconds': 0,
                'sessions': []
            }
        
        self.usage[today][mac]['total_seconds'] += duration_seconds
        self.usage[today][mac]['last_update'] = datetime.now().isoformat()
        self._save_usage()
    
    def get_today_usage(self, mac: str) -> int:
        """获取设备今日使用时长（秒）"""
        mac = mac.lower()
        today = datetime.now().strftime('%Y-%m-%d')
        
        if today in self.usage and mac in self.usage[today]:
            return self.usage[today][mac].get('total_seconds', 0)
        return 0
    
    def get_usage_history(self, mac: str, days: int = 7) -> List[Dict]:
        """获取设备使用历史"""
        mac = mac.lower()
        history = []
        
        for i in range(days):
            date = (datetime.now() - timedelta(days=i)).strftime('%Y-%m-%d')
            if date in self.usage and mac in self.usage[date]:
                history.append({
                    'date': date,
                    'total_seconds': self.usage[date][mac].get('total_seconds', 0)
                })
        
        return sorted(history, key=lambda x: x['date'])
    
    def delete_device(self, mac: str) -> bool:
        """删除设备"""
        mac = mac.lower()
        if mac in self.devices:
            del self.devices[mac]
            self._save_devices()
            return True
        return False

