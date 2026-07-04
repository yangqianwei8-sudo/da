"""
家长控制模块
负责时间规则管理、访问控制、自动执行
"""
import json
import os
from typing import Dict, List, Optional
from datetime import datetime, time, timedelta
from device_manager import DeviceManager


class TimeRule:
    """时间规则类"""
    
    def __init__(self, rule_data: Dict):
        self.id = rule_data.get('id', '')
        self.name = rule_data.get('name', '')
        self.target_devices = rule_data.get('target_devices', [])  # MAC地址列表
        self.target_types = rule_data.get('target_types', [])  # 设备类型列表
        self.rule_type = rule_data.get('rule_type', 'time_limit')  # time_limit, time_slot
        self.daily_limit = rule_data.get('daily_limit', 0)  # 每日限制（秒）
        self.time_slots = rule_data.get('time_slots', [])  # 时间段列表
        self.weekdays = rule_data.get('weekdays', [1, 2, 3, 4, 5, 6, 7])  # 1-7 周一到周日
        self.enabled = rule_data.get('enabled', True)
        self.priority = rule_data.get('priority', 0)  # 优先级，数字越大优先级越高
    
    def to_dict(self) -> Dict:
        """转换为字典"""
        return {
            'id': self.id,
            'name': self.name,
            'target_devices': self.target_devices,
            'target_types': self.target_types,
            'rule_type': self.rule_type,
            'daily_limit': self.daily_limit,
            'time_slots': self.time_slots,
            'weekdays': self.weekdays,
            'enabled': self.enabled,
            'priority': self.priority
        }
    
    def matches_device(self, mac: str, device_type: str) -> bool:
        """检查规则是否匹配设备"""
        if not self.enabled:
            return False
        
        # 检查MAC地址匹配
        if self.target_devices and mac.lower() in [d.lower() for d in self.target_devices]:
            return True
        
        # 检查设备类型匹配
        if self.target_types and device_type in self.target_types:
            return True
        
        return False
    
    def matches_date(self, date: datetime) -> bool:
        """检查规则是否匹配日期"""
        weekday = date.weekday() + 1  # 0-6 -> 1-7
        return weekday in self.weekdays
    
    def matches_time(self, current_time: time) -> bool:
        """检查规则是否匹配时间（时间段规则）"""
        if self.rule_type != 'time_slot' or not self.time_slots:
            return True  # 时间限制规则不检查时间段
        
        for slot in self.time_slots:
            start_str = slot.get('start', '00:00')
            end_str = slot.get('end', '23:59')
            
            try:
                start = datetime.strptime(start_str, '%H:%M').time()
                end = datetime.strptime(end_str, '%H:%M').time()
                
                if start <= end:
                    # 正常时间段（如 18:00-20:00）
                    if start <= current_time <= end:
                        return True
                else:
                    # 跨天时间段（如 22:00-02:00）
                    if current_time >= start or current_time <= end:
                        return True
            except:
                continue
        
        return False
    
    def is_allowed(self, mac: str, device_type: str, current_time: datetime, 
                   today_usage: int) -> bool:
        """检查设备在当前规则下是否允许访问"""
        if not self.matches_device(mac, device_type):
            return None  # 不匹配此规则
        
        if not self.matches_date(current_time):
            return None  # 日期不匹配
        
        # 时间段规则
        if self.rule_type == 'time_slot':
            if self.matches_time(current_time.time()):
                return True
            else:
                return False
        
        # 时间限制规则
        if self.rule_type == 'time_limit':
            if self.matches_time(current_time.time()):  # 在允许的时间段内
                if today_usage < self.daily_limit:
                    return True
                else:
                    return False  # 超过每日限制
            else:
                return False  # 不在允许的时间段内
        
        return True


class ParentalControl:
    """家长控制系统"""
    
    def __init__(self, data_dir: str = './data', device_manager: DeviceManager = None):
        self.data_dir = data_dir
        self.rules_file = os.path.join(data_dir, 'rules.json')
        self.control_file = os.path.join(data_dir, 'control.json')
        os.makedirs(data_dir, exist_ok=True)
        
        self.device_manager = device_manager or DeviceManager(data_dir)
        self.rules = self._load_rules()
        self.control_state = self._load_control_state()
    
    def _load_rules(self) -> List[TimeRule]:
        """加载规则"""
        if os.path.exists(self.rules_file):
            try:
                with open(self.rules_file, 'r', encoding='utf-8') as f:
                    rules_data = json.load(f)
                    return [TimeRule(rule) for rule in rules_data]
            except:
                return []
        return []
    
    def _save_rules(self):
        """保存规则"""
        rules_data = [rule.to_dict() for rule in self.rules]
        with open(self.rules_file, 'w', encoding='utf-8') as f:
            json.dump(rules_data, f, ensure_ascii=False, indent=2)
    
    def _load_control_state(self) -> Dict:
        """加载控制状态"""
        if os.path.exists(self.control_file):
            try:
                with open(self.control_file, 'r', encoding='utf-8') as f:
                    return json.load(f)
            except:
                return {}
        return {}
    
    def _save_control_state(self):
        """保存控制状态"""
        with open(self.control_file, 'w', encoding='utf-8') as f:
            json.dump(self.control_state, f, ensure_ascii=False, indent=2)
    
    def create_rule(self, rule_data: Dict) -> TimeRule:
        """创建规则"""
        if 'id' not in rule_data:
            rule_data['id'] = f"rule_{datetime.now().strftime('%Y%m%d%H%M%S')}"
        
        rule = TimeRule(rule_data)
        self.rules.append(rule)
        self._save_rules()
        return rule
    
    def update_rule(self, rule_id: str, rule_data: Dict) -> Optional[TimeRule]:
        """更新规则"""
        for i, rule in enumerate(self.rules):
            if rule.id == rule_id:
                # 更新规则属性
                for key, value in rule_data.items():
                    if hasattr(rule, key):
                        setattr(rule, key, value)
                self._save_rules()
                return rule
        return None
    
    def delete_rule(self, rule_id: str) -> bool:
        """删除规则"""
        for i, rule in enumerate(self.rules):
            if rule.id == rule_id:
                del self.rules[i]
                self._save_rules()
                return True
        return False
    
    def get_rules(self) -> List[Dict]:
        """获取所有规则"""
        return [rule.to_dict() for rule in self.rules]
    
    def get_rule(self, rule_id: str) -> Optional[Dict]:
        """获取规则"""
        for rule in self.rules:
            if rule.id == rule_id:
                return rule.to_dict()
        return None
    
    def check_device_access(self, mac: str) -> Dict:
        """检查设备访问权限"""
        device = self.device_manager.get_device(mac)
        if not device:
            return {'allowed': False, 'reason': '设备未注册'}
        
        # 检查手动禁止状态
        if device.get('blocked', False):
            return {'allowed': False, 'reason': '设备已被手动禁止'}
        
        # 检查临时控制状态
        mac_lower = mac.lower()
        if mac_lower in self.control_state:
            temp_control = self.control_state[mac_lower]
            if temp_control.get('type') == 'block':
                return {'allowed': False, 'reason': '设备已被临时禁止'}
            elif temp_control.get('type') == 'allow':
                expire_time = datetime.fromisoformat(temp_control.get('expire_time', ''))
                if datetime.now() < expire_time:
                    return {'allowed': True, 'reason': '临时允许访问'}
                else:
                    # 临时允许已过期，删除
                    del self.control_state[mac_lower]
                    self._save_control_state()
        
        # 如果不是儿童设备，直接允许
        if device.get('group') != 'children':
            return {'allowed': True, 'reason': '非儿童设备'}
        
        # 应用规则
        current_time = datetime.now()
        device_type = device.get('type', 'unknown')
        today_usage = self.device_manager.get_today_usage(mac)
        
        # 按优先级排序规则
        matching_rules = []
        for rule in self.rules:
            result = rule.is_allowed(mac, device_type, current_time, today_usage)
            if result is not None:
                matching_rules.append((rule.priority, result, rule))
        
        if not matching_rules:
            # 没有匹配的规则，默认允许（或可以根据需要改为禁止）
            return {'allowed': True, 'reason': '无匹配规则'}
        
        # 选择最高优先级的规则
        matching_rules.sort(key=lambda x: x[0], reverse=True)
        _, allowed, rule = matching_rules[0]
        
        if allowed:
            reason = f"规则允许: {rule.name}"
            if rule.rule_type == 'time_limit':
                remaining = rule.daily_limit - today_usage
                reason += f" (剩余: {remaining // 60}分钟)"
        else:
            reason = f"规则禁止: {rule.name}"
            if rule.rule_type == 'time_limit':
                reason += f" (已使用: {today_usage // 60}分钟 / 限制: {rule.daily_limit // 60}分钟)"
            elif rule.rule_type == 'time_slot':
                reason += " (不在允许时间段内)"
        
        return {
            'allowed': allowed,
            'reason': reason,
            'rule_id': rule.id,
            'rule_name': rule.name,
            'today_usage': today_usage,
            'daily_limit': rule.daily_limit if rule.rule_type == 'time_limit' else None
        }
    
    def temporary_allow(self, mac: str, minutes: int = 30) -> bool:
        """临时允许设备访问"""
        mac_lower = mac.lower()
        expire_time = datetime.now() + timedelta(minutes=minutes)
        self.control_state[mac_lower] = {
            'type': 'allow',
            'expire_time': expire_time.isoformat(),
            'created_at': datetime.now().isoformat()
        }
        self._save_control_state()
        return True
    
    def temporary_block(self, mac: str) -> bool:
        """临时禁止设备访问"""
        mac_lower = mac.lower()
        self.control_state[mac_lower] = {
            'type': 'block',
            'created_at': datetime.now().isoformat()
        }
        self._save_control_state()
        return True
    
    def remove_temporary_control(self, mac: str) -> bool:
        """移除临时控制"""
        mac_lower = mac.lower()
        if mac_lower in self.control_state:
            del self.control_state[mac_lower]
            self._save_control_state()
            return True
        return False
    
    def block_all_children(self) -> int:
        """禁止所有儿童设备"""
        count = 0
        for device in self.device_manager.get_children_devices():
            if self.device_manager.block_device(device['mac']):
                count += 1
        return count
    
    def unblock_all_children(self) -> int:
        """允许所有儿童设备"""
        count = 0
        for device in self.device_manager.get_children_devices():
            if self.device_manager.unblock_device(device['mac']):
                count += 1
        return count

