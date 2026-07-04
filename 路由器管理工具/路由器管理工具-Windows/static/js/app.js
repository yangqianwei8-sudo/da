// 路由器管理工具 - 前端JavaScript
const API_BASE = '/api';
let socket = null;

// 初始化
document.addEventListener('DOMContentLoaded', function() {
    initSocket();
    loadAllData();
    
    // 每30秒自动刷新
    setInterval(loadAllData, 30000);
});

// 初始化WebSocket连接
function initSocket() {
    // 使用完整的URL，避免连接问题
    const protocol = window.location.protocol === 'https:' ? 'https:' : 'http:';
    const host = window.location.host;
    socket = io(protocol + '//' + host, {
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionAttempts: 5
    });
    
    socket.on('connect', function() {
        console.log('WebSocket连接成功');
        updateConnectionStatus(true);
    });
    
    socket.on('disconnect', function() {
        console.log('WebSocket断开连接');
        updateConnectionStatus(false);
    });
    
    socket.on('status_update', function(data) {
        console.log('收到状态更新:', data);
        updateRouterStatus(data.status);
        updateDevicesList(data.devices);
    });
    
    socket.on('error', function(data) {
        console.error('错误:', data);
        showError(data.message);
    });
}

// 更新连接状态
function updateConnectionStatus(connected) {
    const statusEl = document.getElementById('connectionStatus');
    const dot = statusEl.querySelector('.status-dot');
    const text = statusEl.querySelector('span:last-child');
    
    if (connected) {
        dot.className = 'status-dot connected';
        text.textContent = '已连接';
    } else {
        dot.className = 'status-dot disconnected';
        text.textContent = '未连接';
    }
}

// 加载所有数据
function loadAllData() {
    refreshStatus();
    refreshDevices();
    refreshWifi();
}

// 刷新路由器状态
async function refreshStatus() {
    try {
        const response = await fetch(`${API_BASE}/status`);
        const result = await response.json();
        
        if (result.success) {
            updateRouterStatus(result.data);
            updateConnectionStatus(result.data.status === 'connected');
        } else {
            showError(result.error || '获取状态失败');
        }
    } catch (error) {
        console.error('获取状态错误:', error);
        showError('无法连接到服务器');
    }
}

// 更新路由器状态显示
function updateRouterStatus(status) {
    const container = document.getElementById('routerStatus');
    
    if (!status) {
        container.innerHTML = '<div class="error-message">无法获取路由器状态</div>';
        return;
    }
    
    let html = `
        <div class="status-item">
            <label>WAN IP:</label>
            <value>${status.wan_ip || '未知'}</value>
        </div>
        <div class="status-item">
            <label>WAN状态:</label>
            <value>${status.wan_status === 'connected' ? '已连接' : '未连接'}</value>
        </div>
        <div class="status-item">
            <label>LAN IP:</label>
            <value>${status.lan_ip || '未知'}</value>
        </div>
    `;
    
    // 显示PON信息（如果是GPON路由器）
    if (status.pon_protocol) {
        html += `
        <div class="status-item">
            <label>PON协议:</label>
            <value>${status.pon_protocol}</value>
        </div>
        <div class="status-item">
            <label>PON状态:</label>
            <value>${status.pon_status === 'connected' ? '已连接' : status.pon_status || '未知'}</value>
        </div>
        `;
    }
    
    // 显示连接时长
    if (status.pon_duration || status.uptime) {
        html += `
        <div class="status-item">
            <label>连接时长:</label>
            <value>${status.pon_duration || status.uptime || '未知'}</value>
        </div>
        `;
    }
    
    // 显示OLT认证状态
    if (status.olt_auth && status.olt_auth !== 'unknown') {
        html += `
        <div class="status-item">
            <label>OLT认证:</label>
            <value>${status.olt_auth === 'succeeded' ? '✓ 成功' : '✗ 失败'}</value>
        </div>
        `;
    }
    
    // 显示IP协议
    if (status.ip_protocol) {
        html += `
        <div class="status-item">
            <label>IP协议:</label>
            <value>${status.ip_protocol}</value>
        </div>
        `;
    }
    
    html += `
        <div class="status-item">
            <label>SSH连接:</label>
            <value>${status.ssh_connected ? '✓' : '✗'}</value>
        </div>
        <div class="status-item">
            <label>HTTP连接:</label>
            <value>${status.http_connected ? '✓' : '✗'}</value>
        </div>
    `;
    
    container.innerHTML = html;
}

// 刷新设备列表
async function refreshDevices() {
    try {
        const response = await fetch(`${API_BASE}/devices`);
        const result = await response.json();
        
        if (result.success) {
            updateDevicesList(result.data);
        } else {
            showError(result.error || '获取设备列表失败');
        }
    } catch (error) {
        console.error('获取设备列表错误:', error);
        showError('无法连接到服务器');
    }
}

// 更新设备列表显示
function updateDevicesList(devices) {
    const container = document.getElementById('devicesList');
    
    if (!devices || devices.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-inbox"></i>
                <p>暂无已连接设备</p>
            </div>
        `;
        return;
    }
    
    const html = devices.map(device => `
        <div class="device-item">
            <div class="device-info">
                <div class="device-name">${device.hostname || device.ip}</div>
                <div class="device-details">
                    <span><i class="fas fa-network-wired"></i> ${device.ip}</span>
                    <span><i class="fas fa-fingerprint"></i> ${device.mac || '未知'}</span>
                </div>
            </div>
            <div class="device-status ${device.status || 'online'}">
                ${device.status === 'online' ? '在线' : '离线'}
            </div>
        </div>
    `).join('');
    
    container.innerHTML = html;
}

// 刷新WiFi信息
async function refreshWifi() {
    try {
        const response = await fetch(`${API_BASE}/wifi`);
        const result = await response.json();
        
        if (result.success) {
            updateWifiInfo(result.data);
        } else {
            showError(result.error || '获取WiFi信息失败');
        }
    } catch (error) {
        console.error('获取WiFi信息错误:', error);
    }
}

// 更新WiFi信息显示
function updateWifiInfo(wifi) {
    const container = document.getElementById('wifiInfo');
    
    if (!wifi) {
        container.innerHTML = '<div class="error-message">无法获取WiFi信息</div>';
        return;
    }
    
    const html = `
        <div class="wifi-info">
            <div class="wifi-item">
                <label>SSID (网络名称)</label>
                <value>${wifi.ssid || '未知'}</value>
            </div>
            <div class="wifi-item">
                <label>安全类型</label>
                <value>${wifi.security || '未知'}</value>
            </div>
            <div class="wifi-item">
                <label>频段</label>
                <value>${wifi.frequency || '未知'}</value>
            </div>
            <div class="wifi-item">
                <label>信道</label>
                <value>${wifi.channel || '未知'}</value>
            </div>
            <div class="wifi-item">
                <label>状态</label>
                <value>${wifi.enabled ? '已启用' : '已禁用'}</value>
            </div>
        </div>
    `;
    
    container.innerHTML = html;
}

// 测试连接
async function testConnection() {
    try {
        const response = await fetch(`${API_BASE}/connection/test`, {
            method: 'POST'
        });
        const result = await response.json();
        
        if (result.success) {
            const data = result.data;
            const message = `
                SSH连接: ${data.ssh_connected ? '✓ 成功' : '✗ 失败'}<br>
                HTTP连接: ${data.http_connected ? '✓ 成功' : '✗ 失败'}
            `;
            showSuccess(message);
            updateConnectionStatus(data.status === 'connected');
        } else {
            showError(result.error || '连接测试失败');
        }
    } catch (error) {
        console.error('连接测试错误:', error);
        showError('无法连接到服务器');
    }
}

// 重启路由器
async function restartRouter() {
    if (!confirm('确定要重启路由器吗？重启后可能需要等待几分钟才能重新连接。')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/restart`, {
            method: 'POST'
        });
        const result = await response.json();
        
        if (result.success) {
            showSuccess(result.data.message || '路由器正在重启...');
        } else {
            showError(result.error || '重启失败');
        }
    } catch (error) {
        console.error('重启错误:', error);
        showError('无法连接到服务器');
    }
}

// 显示错误消息
function showError(message) {
    // 可以在这里实现一个全局的消息提示系统
    console.error('错误:', message);
    alert('错误: ' + message);
}

// 显示成功消息
function showSuccess(message) {
    // 可以在这里实现一个全局的消息提示系统
    console.log('成功:', message);
    // 如果消息包含失败信息，使用更友好的提示
    if (message.includes('失败')) {
        alert('连接测试完成\n\n' + message + '\n\n提示：即使连接失败，您仍可以在"家长控制"页面手动注册设备并创建规则。');
    } else {
        alert('成功: ' + message);
    }
}

