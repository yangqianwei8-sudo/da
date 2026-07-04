"""
路由器管理工具 - Flask应用主文件
"""
from flask import Flask, jsonify, request, render_template
from flask_cors import CORS
from flask_socketio import SocketIO, emit
from config import Config
from router_connection import RouterManager
from device_manager import DeviceManager
from parental_control import ParentalControl
from router_access_control import RouterAccessControl
from scheduler import ControlScheduler
import json
import os

app = Flask(__name__, 
            template_folder='templates',
            static_folder='static')
app.config.from_object(Config)
CORS(app)
# 使用threading模式，避免eventlet的问题
socketio = SocketIO(app, 
                    cors_allowed_origins="*",
                    async_mode='threading',
                    logger=False,
                    engineio_logger=False)

# 初始化路由器管理器（延迟初始化，避免启动失败）
router_manager = None
device_manager = None
parental_control = None
router_access_control = None
scheduler = None

def init_modules():
    """初始化所有模块"""
    global router_manager, device_manager, parental_control, router_access_control, scheduler
    try:
        router_manager = RouterManager(Config)
        device_manager = DeviceManager(Config.DATA_DIR)
        parental_control = ParentalControl(Config.DATA_DIR, device_manager)
        router_access_control = RouterAccessControl(router_manager.router)
        scheduler = ControlScheduler(parental_control, router_access_control, device_manager)
        scheduler.start()
        print("所有模块初始化成功")
    except Exception as e:
        print(f"模块初始化警告: {e}")
        print("Web服务仍可启动，但部分功能可能不可用")

# 延迟初始化
init_modules()


def check_router_manager():
    """检查路由器管理器是否初始化"""
    if not router_manager:
        raise Exception('路由器管理器未初始化，请检查路由器配置')


def check_device_manager():
    """检查设备管理器是否初始化"""
    if not device_manager:
        raise Exception('设备管理器未初始化')


def check_parental_control():
    """检查家长控制模块是否初始化"""
    if not parental_control:
        raise Exception('家长控制模块未初始化')


@app.route('/')
def index():
    """主页"""
    return render_template('index.html')


@app.route('/api/status', methods=['GET'])
def get_status():
    """获取路由器状态"""
    try:
        if not router_manager:
            return jsonify({'success': False, 'error': '路由器管理器未初始化'}), 500
        status = router_manager.get_status()
        connection = router_manager.test_connection()
        status.update(connection)
        return jsonify({'success': True, 'data': status})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/devices', methods=['GET'])
def get_devices():
    """获取已连接设备列表"""
    try:
        if not router_manager or not device_manager:
            return jsonify({'success': False, 'error': '模块未初始化'}), 500
        
        # 从路由器获取设备
        router_devices = router_manager.get_devices() if router_manager else []
        
        # 更新设备管理器中的设备信息
        for device in router_devices:
            device_manager.register_device(
                mac=device.get('mac', ''),
                ip=device.get('ip', ''),
                hostname=device.get('hostname', '')
            )
        
        # 获取所有注册的设备（包含家长控制信息）
        all_devices = device_manager.get_all_devices()
        
        # 添加使用统计和访问状态
        for device in all_devices:
            mac = device['mac']
            device['today_usage'] = device_manager.get_today_usage(mac)
            if parental_control:
                access_info = parental_control.check_device_access(mac)
                device['access_allowed'] = access_info.get('allowed', True)
                device['access_reason'] = access_info.get('reason', '')
                if 'daily_limit' in access_info and access_info['daily_limit']:
                    device['daily_limit'] = access_info['daily_limit']
                    device['remaining_time'] = max(0, access_info['daily_limit'] - device['today_usage'])
            else:
                device['access_allowed'] = True
                device['access_reason'] = '家长控制模块未初始化'
        
        return jsonify({'success': True, 'data': all_devices})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/wifi', methods=['GET'])
def get_wifi():
    """获取WiFi信息"""
    try:
        check_router_manager()
        wifi_info = router_manager.get_wifi_info()
        return jsonify({'success': True, 'data': wifi_info})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/wifi', methods=['POST'])
def update_wifi():
    """更新WiFi设置"""
    try:
        data = request.json
        # 这里需要实现具体的WiFi更新逻辑
        # 由于不同路由器API不同，这里提供接口框架
        return jsonify({
            'success': True, 
            'message': 'WiFi设置已更新（功能待实现）',
            'data': data
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/restart', methods=['POST'])
def restart():
    """重启路由器"""
    try:
        check_router_manager()
        result = router_manager.restart()
        return jsonify({'success': True, 'data': result})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/connection/test', methods=['POST'])
def test_connection():
    """测试路由器连接"""
    try:
        check_router_manager()
        result = router_manager.test_connection()
        return jsonify({'success': True, 'data': result})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@socketio.on('connect')
def handle_connect():
    """WebSocket连接"""
    print('客户端已连接')
    emit('status', {'message': '连接成功'})


@socketio.on('disconnect')
def handle_disconnect():
    """WebSocket断开"""
    print('客户端已断开')


@socketio.on('request_status')
def handle_status_request():
    """处理状态请求"""
    try:
        if router_manager:
            status = router_manager.get_status()
            devices = router_manager.get_devices()
            emit('status_update', {
                'status': status,
                'devices': devices
            })
        else:
            emit('error', {'message': '路由器管理器未初始化'})
    except Exception as e:
        emit('error', {'message': str(e)})


# ==================== 家长控制API ====================

@app.route('/api/parental/devices', methods=['GET'])
def get_parental_devices():
    """获取家长控制设备列表"""
    try:
        if not device_manager:
            return jsonify({'success': False, 'error': '设备管理器未初始化'}), 500
        devices = device_manager.get_all_devices()
        for device in devices:
            mac = device['mac']
            device['today_usage'] = device_manager.get_today_usage(mac)
            if parental_control:
                access_info = parental_control.check_device_access(mac)
                device['access_allowed'] = access_info.get('allowed', True)
                device['access_reason'] = access_info.get('reason', '')
            else:
                device['access_allowed'] = True
                device['access_reason'] = '家长控制模块未初始化'
        return jsonify({'success': True, 'data': devices})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/parental/devices', methods=['POST'])
def register_device():
    """注册/更新设备"""
    try:
        check_device_manager()
        data = request.json
        device = device_manager.register_device(
            mac=data.get('mac', ''),
            ip=data.get('ip', ''),
            hostname=data.get('hostname', ''),
            name=data.get('name', ''),
            device_type=data.get('type', ''),
            group=data.get('group', 'children'),
            owner=data.get('owner', '')
        )
        return jsonify({'success': True, 'data': device})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/parental/devices/<mac>', methods=['PUT'])
def update_device(mac):
    """更新设备信息"""
    try:
        check_device_manager()
        data = request.json
        device = device_manager.update_device(mac, **data)
        if device:
            return jsonify({'success': True, 'data': device})
        else:
            return jsonify({'success': False, 'error': '设备不存在'}), 404
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/parental/devices/<mac>/block', methods=['POST'])
def block_device(mac):
    """禁止设备"""
    try:
        check_device_manager()
        device_manager.block_device(mac)
        if router_access_control:
            router_access_control.block_device(mac)
        return jsonify({'success': True, 'message': '设备已禁止'})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/parental/devices/<mac>/unblock', methods=['POST'])
def unblock_device(mac):
    """允许设备"""
    try:
        check_device_manager()
        device_manager.unblock_device(mac)
        if router_access_control:
            router_access_control.unblock_device(mac)
        return jsonify({'success': True, 'message': '设备已允许'})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/parental/devices/<mac>/temporary-allow', methods=['POST'])
def temporary_allow_device(mac):
    """临时允许设备"""
    try:
        check_parental_control()
        data = request.json
        minutes = data.get('minutes', 30)
        parental_control.temporary_allow(mac, minutes)
        if router_access_control:
            router_access_control.unblock_device(mac)
        return jsonify({'success': True, 'message': f'设备已临时允许{minutes}分钟'})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/parental/rules', methods=['GET'])
def get_rules():
    """获取所有规则"""
    try:
        check_parental_control()
        rules = parental_control.get_rules()
        return jsonify({'success': True, 'data': rules})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/parental/rules', methods=['POST'])
def create_rule():
    """创建规则"""
    try:
        check_parental_control()
        data = request.json
        rule = parental_control.create_rule(data)
        return jsonify({'success': True, 'data': rule.to_dict()})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/parental/rules/<rule_id>', methods=['PUT'])
def update_rule(rule_id):
    """更新规则"""
    try:
        check_parental_control()
        data = request.json
        rule = parental_control.update_rule(rule_id, data)
        if rule:
            return jsonify({'success': True, 'data': rule.to_dict()})
        else:
            return jsonify({'success': False, 'error': '规则不存在'}), 404
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/parental/rules/<rule_id>', methods=['DELETE'])
def delete_rule(rule_id):
    """删除规则"""
    try:
        check_parental_control()
        success = parental_control.delete_rule(rule_id)
        if success:
            return jsonify({'success': True, 'message': '规则已删除'})
        else:
            return jsonify({'success': False, 'error': '规则不存在'}), 404
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/parental/usage/<mac>', methods=['GET'])
def get_device_usage(mac):
    """获取设备使用统计"""
    try:
        check_device_manager()
        today_usage = device_manager.get_today_usage(mac)
        history = device_manager.get_usage_history(mac, days=7)
        return jsonify({
            'success': True,
            'data': {
                'today_usage': today_usage,
                'history': history
            }
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/parental/block-all', methods=['POST'])
def block_all_children():
    """禁止所有儿童设备"""
    try:
        check_parental_control()
        check_device_manager()
        count = parental_control.block_all_children()
        if router_access_control:
            for device in device_manager.get_children_devices():
                router_access_control.block_device(device['mac'])
        return jsonify({'success': True, 'message': f'已禁止{count}个设备'})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/parental/unblock-all', methods=['POST'])
def unblock_all_children():
    """允许所有儿童设备"""
    try:
        check_parental_control()
        check_device_manager()
        count = parental_control.unblock_all_children()
        if router_access_control:
            for device in device_manager.get_children_devices():
                router_access_control.unblock_device(device['mac'])
        return jsonify({'success': True, 'message': f'已允许{count}个设备'})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/parental')
def parental_control_page():
    """家长控制页面"""
    return render_template('parental_control.html')


if __name__ == '__main__':
    Config.init_app(app)
    socketio.run(app, 
                host=Config.HOST, 
                port=Config.PORT, 
                debug=Config.DEBUG,
                allow_unsafe_werkzeug=True)

