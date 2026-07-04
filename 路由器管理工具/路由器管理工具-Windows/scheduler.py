"""
定时任务模块
负责定期检查设备状态并执行访问控制
"""
import threading
import time
from datetime import datetime
from typing import Optional
from parental_control import ParentalControl
from router_access_control import RouterAccessControl
from device_manager import DeviceManager


class ControlScheduler:
    """控制调度器"""
    
    def __init__(self, parental_control: ParentalControl, 
                 router_access_control: RouterAccessControl,
                 device_manager: DeviceManager,
                 check_interval: int = 60):
        self.parental_control = parental_control
        self.router_access_control = router_access_control
        self.device_manager = device_manager
        self.check_interval = check_interval  # 检查间隔（秒）
        self.running = False
        self.thread: Optional[threading.Thread] = None
        self.last_check_time = {}
    
    def start(self):
        """启动调度器"""
        if self.running:
            return
        
        self.running = True
        self.thread = threading.Thread(target=self._run, daemon=True)
        self.thread.start()
        print(f"家长控制调度器已启动，检查间隔: {self.check_interval}秒")
    
    def stop(self):
        """停止调度器"""
        self.running = False
        if self.thread:
            self.thread.join(timeout=5)
        print("家长控制调度器已停止")
    
    def _run(self):
        """运行循环"""
        while self.running:
            try:
                self._check_and_control()
                time.sleep(self.check_interval)
            except Exception as e:
                print(f"调度器错误: {e}")
                time.sleep(self.check_interval)
    
    def _check_and_control(self):
        """检查并控制设备"""
        current_time = datetime.now()
        devices_to_block = []
        
        # 获取所有儿童设备
        children_devices = self.device_manager.get_children_devices()
        
        for device in children_devices:
            mac = device['mac']
            
            # 检查设备访问权限
            access_info = self.parental_control.check_device_access(mac)
            
            # 记录使用时长（如果设备在线）
            if self._is_device_online(mac):
                self._update_usage(mac)
            
            # 如果需要禁止
            if not access_info.get('allowed', True):
                devices_to_block.append(mac)
        
        # 同步路由器访问控制
        self.router_access_control.sync_blocked_devices(devices_to_block)
        
        # 更新设备管理器中的禁止状态
        for device in children_devices:
            mac = device['mac']
            should_block = mac in devices_to_block
            current_blocked = device.get('blocked', False)
            
            if should_block != current_blocked:
                if should_block:
                    self.device_manager.block_device(mac)
                else:
                    self.device_manager.unblock_device(mac)
    
    def _is_device_online(self, mac: str) -> bool:
        """检查设备是否在线"""
        device = self.device_manager.get_device(mac)
        if not device:
            return False
        
        # 检查最后在线时间
        last_seen = device.get('last_seen')
        if not last_seen:
            return False
        
        try:
            last_seen_time = datetime.fromisoformat(last_seen)
            # 如果5分钟内在线过，认为是在线
            time_diff = (datetime.now() - last_seen_time).total_seconds()
            return time_diff < 300  # 5分钟
        except:
            return False
    
    def _update_usage(self, mac: str):
        """更新设备使用时长"""
        current_time = datetime.now()
        last_check = self.last_check_time.get(mac)
        
        if last_check:
            # 计算使用时长
            duration = (current_time - last_check).total_seconds()
            if duration > 0 and duration < self.check_interval * 2:  # 防止异常值
                self.device_manager.record_usage(mac, int(duration))
        
        self.last_check_time[mac] = current_time

