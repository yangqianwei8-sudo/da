"""
路由器访问控制模块
负责通过路由器控制设备网络访问
"""
from typing import Dict, List, Optional
from router_connection import RouterConnection


class RouterAccessControl:
    """路由器访问控制器"""
    
    def __init__(self, router: RouterConnection):
        self.router = router
        self.blocked_devices = set()  # 当前被禁止的设备MAC地址
    
    def block_device(self, mac: str) -> bool:
        """禁止设备访问网络"""
        mac = mac.lower()
        
        if mac in self.blocked_devices:
            return True  # 已经禁止
        
        # 尝试通过iptables禁止
        success = self._block_via_iptables(mac)
        
        if success:
            self.blocked_devices.add(mac)
            return True
        
        # 如果iptables失败，尝试其他方法
        return self._block_via_router_api(mac)
    
    def unblock_device(self, mac: str) -> bool:
        """允许设备访问网络"""
        mac = mac.lower()
        
        if mac not in self.blocked_devices:
            return True  # 已经允许
        
        # 尝试通过iptables允许
        success = self._unblock_via_iptables(mac)
        
        if success:
            self.blocked_devices.discard(mac)
            return True
        
        # 如果iptables失败，尝试其他方法
        return self._unblock_via_router_api(mac)
    
    def _block_via_iptables(self, mac: str) -> bool:
        """通过iptables禁止设备"""
        # 添加iptables规则禁止MAC地址
        command = f"iptables -A FORWARD -m mac --mac-source {mac} -j DROP"
        result = self.router.execute_command(command)
        return result is not None
    
    def _unblock_via_iptables(self, mac: str) -> bool:
        """通过iptables允许设备"""
        # 删除iptables规则
        command = f"iptables -D FORWARD -m mac --mac-source {mac} -j DROP"
        result = self.router.execute_command(command)
        return result is not None
    
    def _block_via_router_api(self, mac: str) -> bool:
        """通过路由器API禁止设备"""
        # 这里需要根据具体路由器品牌实现
        # 例如：TP-Link、华为等都有自己的API
        
        if self.router.router_type == 'tplink':
            # TP-Link API实现
            return self._block_tplink(mac)
        elif self.router.router_type == 'huawei':
            # 华为路由器API实现
            return self._block_huawei(mac)
        else:
            # 通用方法：尝试通过Web界面
            return False
    
    def _unblock_via_router_api(self, mac: str) -> bool:
        """通过路由器API允许设备"""
        if self.router.router_type == 'tplink':
            return self._unblock_tplink(mac)
        elif self.router.router_type == 'huawei':
            return self._unblock_huawei(mac)
        else:
            return False
    
    def _block_tplink(self, mac: str) -> bool:
        """TP-Link路由器禁止设备"""
        # TP-Link特定实现
        # 需要根据具体型号实现
        endpoint = "/cgi-bin/luci/admin/network/mac_filter"
        data = {
            'action': 'add',
            'mac': mac,
            'type': 'deny'
        }
        result = self.router.http_request('POST', endpoint, data)
        return result is not None and result.get('status') == 'success'
    
    def _unblock_tplink(self, mac: str) -> bool:
        """TP-Link路由器允许设备"""
        endpoint = "/cgi-bin/luci/admin/network/mac_filter"
        data = {
            'action': 'remove',
            'mac': mac
        }
        result = self.router.http_request('POST', endpoint, data)
        return result is not None and result.get('status') == 'success'
    
    def _block_huawei(self, mac: str) -> bool:
        """华为路由器禁止设备"""
        if hasattr(self.router, 'block_device_via_mac'):
            return self.router.block_device_via_mac(mac)
        return False
    
    def _unblock_huawei(self, mac: str) -> bool:
        """华为路由器允许设备"""
        if hasattr(self.router, 'unblock_device_via_mac'):
            return self.router.unblock_device_via_mac(mac)
        return False
    
    def get_blocked_devices(self) -> List[str]:
        """获取当前被禁止的设备列表"""
        return list(self.blocked_devices)
    
    def sync_blocked_devices(self, devices_to_block: List[str]):
        """同步禁止设备列表"""
        devices_to_block = [mac.lower() for mac in devices_to_block]
        
        # 取消禁止不在列表中的设备
        to_unblock = self.blocked_devices - set(devices_to_block)
        for mac in to_unblock:
            self.unblock_device(mac)
        
        # 禁止列表中的设备
        to_block = set(devices_to_block) - self.blocked_devices
        for mac in to_block:
            self.block_device(mac)

