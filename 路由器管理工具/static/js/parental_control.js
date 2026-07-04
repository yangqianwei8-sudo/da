// 家长控制前端JavaScript
const API_BASE = '/api/parental';

// 初始化
document.addEventListener('DOMContentLoaded', function() {
    loadAllData();
    
    // 每30秒自动刷新
    setInterval(loadAllData, 30000);
});

// 加载所有数据
async function loadAllData() {
    await Promise.all([
        loadDevices(),
        loadRules(),
        loadStats()
    ]);
}

// 加载设备列表
async function loadDevices() {
    try {
        const response = await fetch(`${API_BASE}/devices`);
        const result = await response.json();
        
        if (result.success) {
            displayDevices(result.data);
        } else {
            showError(result.error || '加载设备失败');
        }
    } catch (error) {
        console.error('加载设备错误:', error);
        showError('无法连接到服务器');
    }
}

// 显示设备列表
function displayDevices(devices) {
    const container = document.getElementById('devicesList');
    
    if (!devices || devices.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-inbox"></i>
                <p>暂无设备</p>
            </div>
        `;
        return;
    }
    
    // 只显示儿童设备
    const childrenDevices = devices.filter(d => d.group === 'children');
    
    if (childrenDevices.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-inbox"></i>
                <p>暂无儿童设备，请先注册设备并设置为儿童设备组</p>
            </div>
        `;
        return;
    }
    
    const html = childrenDevices.map(device => {
        const allowed = device.access_allowed;
        const todayUsage = device.today_usage || 0;
        const dailyLimit = device.daily_limit || 0;
        const remaining = dailyLimit > 0 ? Math.max(0, dailyLimit - todayUsage) : 0;
        const usagePercent = dailyLimit > 0 ? (todayUsage / dailyLimit * 100) : 0;
        
        const deviceTypeNames = {
            'phone': '手机',
            'tablet': '平板',
            'computer': '电脑',
            'tv': '电视',
            'unknown': '未知'
        };
        
        const typeName = deviceTypeNames[device.type] || '未知';
        
        return `
            <div class="device-card ${allowed ? 'allowed' : 'blocked'}">
                <div class="device-header">
                    <div class="device-name">
                        <span class="device-type-badge ${device.type}">${typeName}</span>
                        ${device.name || device.hostname || device.mac}
                    </div>
                    <div class="device-status ${allowed ? 'allowed' : 'blocked'}">
                        <i class="fas fa-${allowed ? 'check-circle' : 'ban'}"></i>
                        ${allowed ? '允许访问' : '禁止访问'}
                    </div>
                </div>
                
                <div class="device-info">
                    <div class="device-info-item">
                        <i class="fas fa-network-wired"></i>
                        <span>IP: ${device.ip || '未知'}</span>
                    </div>
                    <div class="device-info-item">
                        <i class="fas fa-fingerprint"></i>
                        <span>MAC: ${device.mac}</span>
                    </div>
                    ${device.owner ? `
                    <div class="device-info-item">
                        <i class="fas fa-user"></i>
                        <span>所有者: ${device.owner}</span>
                    </div>
                    ` : ''}
                </div>
                
                ${dailyLimit > 0 ? `
                <div class="device-usage">
                    <div style="display: flex; justify-content: space-between; font-size: 14px; margin-bottom: 5px;">
                        <span>今日使用: ${formatTime(todayUsage)} / ${formatTime(dailyLimit)}</span>
                        <span>剩余: ${formatTime(remaining)}</span>
                    </div>
                    <div class="usage-bar">
                        <div class="usage-bar-fill ${usagePercent > 80 ? 'danger' : usagePercent > 60 ? 'warning' : ''}" 
                             style="width: ${Math.min(usagePercent, 100)}%"></div>
                    </div>
                </div>
                ` : ''}
                
                <div style="font-size: 12px; color: #666; margin-top: 8px;">
                    ${device.access_reason || ''}
                </div>
                
                <div class="device-actions">
                    ${allowed ? `
                    <button class="btn btn-warning btn-sm" onclick="blockDevice('${device.mac}')">
                        <i class="fas fa-ban"></i> 禁止
                    </button>
                    <button class="btn btn-secondary btn-sm" onclick="temporaryAllow('${device.mac}')">
                        <i class="fas fa-clock"></i> 临时允许30分钟
                    </button>
                    ` : `
                    <button class="btn btn-success btn-sm" onclick="unblockDevice('${device.mac}')">
                        <i class="fas fa-check"></i> 允许
                    </button>
                    `}
                </div>
            </div>
        `;
    }).join('');
    
    container.innerHTML = html;
}

// 加载规则列表
async function loadRules() {
    try {
        const response = await fetch(`${API_BASE}/rules`);
        const result = await response.json();
        
        if (result.success) {
            displayRules(result.data);
            updateDeviceSelect(result.data);
        } else {
            showError(result.error || '加载规则失败');
        }
    } catch (error) {
        console.error('加载规则错误:', error);
    }
}

// 显示规则列表
function displayRules(rules) {
    const container = document.getElementById('rulesList');
    
    if (!rules || rules.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-inbox"></i>
                <p>暂无规则，点击"新建规则"创建</p>
            </div>
        `;
        return;
    }
    
    const html = rules.map(rule => {
        const weekdays = rule.weekdays || [];
        const weekdayNames = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
        const weekdayText = weekdays.map(d => weekdayNames[d - 1]).join('、') || '每天';
        
        let ruleDesc = '';
        if (rule.rule_type === 'time_limit') {
            ruleDesc = `每日限制: ${rule.daily_limit / 60}分钟`;
        } else if (rule.rule_type === 'time_slot') {
            const slots = rule.time_slots || [];
            ruleDesc = `时间段: ${slots.map(s => `${s.start}-${s.end}`).join(', ')}`;
        }
        
        return `
            <div class="rule-item">
                <div class="rule-header">
                    <div class="rule-name">${rule.name}</div>
                    <div class="rule-toggle">
                        <label class="switch">
                            <input type="checkbox" ${rule.enabled ? 'checked' : ''} 
                                   onchange="toggleRule('${rule.id}', this.checked)">
                            <span class="slider"></span>
                        </label>
                        <span>${rule.enabled ? '启用' : '禁用'}</span>
                    </div>
                </div>
                <div class="rule-details">
                    <div><strong>适用日期:</strong> ${weekdayText}</div>
                    <div><strong>规则:</strong> ${ruleDesc}</div>
                    <div><strong>优先级:</strong> ${rule.priority}</div>
                </div>
                <div class="rule-actions">
                    <button class="btn btn-warning btn-sm" onclick="editRule('${rule.id}')">
                        <i class="fas fa-edit"></i> 编辑
                    </button>
                    <button class="btn btn-danger btn-sm" onclick="deleteRule('${rule.id}')">
                        <i class="fas fa-trash"></i> 删除
                    </button>
                </div>
            </div>
        `;
    }).join('');
    
    container.innerHTML = html;
}

// 加载统计信息
async function loadStats() {
    try {
        const response = await fetch(`${API_BASE}/devices`);
        const result = await response.json();
        
        if (result.success) {
            displayStats(result.data);
        }
    } catch (error) {
        console.error('加载统计错误:', error);
    }
}

// 显示统计信息
function displayStats(devices) {
    const childrenDevices = devices.filter(d => d.group === 'children');
    const totalUsage = childrenDevices.reduce((sum, d) => sum + (d.today_usage || 0), 0);
    const onlineCount = childrenDevices.filter(d => d.access_allowed).length;
    const blockedCount = childrenDevices.filter(d => !d.access_allowed).length;
    
    const container = document.getElementById('usageStats');
    container.innerHTML = `
        <div class="stats-grid">
            <div class="stat-card">
                <div class="stat-label">儿童设备总数</div>
                <div class="stat-value">${childrenDevices.length}</div>
            </div>
            <div class="stat-card">
                <div class="stat-label">在线设备</div>
                <div class="stat-value" style="color: #10b981;">${onlineCount}</div>
            </div>
            <div class="stat-card">
                <div class="stat-label">已禁止设备</div>
                <div class="stat-value" style="color: #ef4444;">${blockedCount}</div>
            </div>
            <div class="stat-card">
                <div class="stat-label">今日总使用时长</div>
                <div class="stat-value">${formatTime(totalUsage)}</div>
            </div>
        </div>
    `;
}

// 禁止设备
async function blockDevice(mac) {
    if (!confirm('确定要禁止此设备访问网络吗？')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/devices/${mac}/block`, {
            method: 'POST'
        });
        const result = await response.json();
        
        if (result.success) {
            showSuccess(result.message || '设备已禁止');
            loadDevices();
        } else {
            showError(result.error || '操作失败');
        }
    } catch (error) {
        showError('无法连接到服务器');
    }
}

// 允许设备
async function unblockDevice(mac) {
    try {
        const response = await fetch(`${API_BASE}/devices/${mac}/unblock`, {
            method: 'POST'
        });
        const result = await response.json();
        
        if (result.success) {
            showSuccess(result.message || '设备已允许');
            loadDevices();
        } else {
            showError(result.error || '操作失败');
        }
    } catch (error) {
        showError('无法连接到服务器');
    }
}

// 临时允许
async function temporaryAllow(mac, minutes = 30) {
    try {
        const response = await fetch(`${API_BASE}/devices/${mac}/temporary-allow`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ minutes })
        });
        const result = await response.json();
        
        if (result.success) {
            showSuccess(result.message || `设备已临时允许${minutes}分钟`);
            loadDevices();
        } else {
            showError(result.error || '操作失败');
        }
    } catch (error) {
        showError('无法连接到服务器');
    }
}

// 禁止所有儿童设备
async function blockAllChildren() {
    if (!confirm('确定要禁止所有儿童设备访问网络吗？')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/block-all`, {
            method: 'POST'
        });
        const result = await response.json();
        
        if (result.success) {
            showSuccess(result.message || '所有设备已禁止');
            loadDevices();
        } else {
            showError(result.error || '操作失败');
        }
    } catch (error) {
        showError('无法连接到服务器');
    }
}

// 允许所有儿童设备
async function unblockAllChildren() {
    try {
        const response = await fetch(`${API_BASE}/unblock-all`, {
            method: 'POST'
        });
        const result = await response.json();
        
        if (result.success) {
            showSuccess(result.message || '所有设备已允许');
            loadDevices();
        } else {
            showError(result.error || '操作失败');
        }
    } catch (error) {
        showError('无法连接到服务器');
    }
}

// 刷新设备列表
function refreshDevices() {
    loadAllData();
}

// 显示创建规则模态框
async function showCreateRuleModal() {
    // 加载设备列表用于选择
    try {
        const response = await fetch(`${API_BASE}/devices`);
        const result = await response.json();
        
        if (result.success) {
            const deviceSelect = document.getElementById('deviceSelect');
            const childrenDevices = result.data.filter(d => d.group === 'children');
            deviceSelect.innerHTML = childrenDevices.map(d => 
                `<option value="${d.mac}">${d.name || d.hostname || d.mac}</option>`
            ).join('');
        }
    } catch (error) {
        console.error('加载设备列表错误:', error);
    }
    
    document.getElementById('ruleModal').style.display = 'block';
}

// 关闭规则模态框
function closeRuleModal() {
    document.getElementById('ruleModal').style.display = 'none';
    document.getElementById('ruleForm').reset();
}

// 更新规则表单
function updateRuleForm() {
    const ruleType = document.getElementById('ruleType').value;
    const dailyLimitGroup = document.getElementById('dailyLimitGroup');
    const timeSlotsGroup = document.getElementById('timeSlotsGroup');
    
    if (ruleType === 'time_limit') {
        dailyLimitGroup.style.display = 'block';
        timeSlotsGroup.style.display = 'none';
    } else {
        dailyLimitGroup.style.display = 'none';
        timeSlotsGroup.style.display = 'block';
    }
}

// 添加时间段
function addTimeSlot() {
    const container = document.getElementById('timeSlots');
    const newSlot = document.createElement('div');
    newSlot.className = 'time-slot';
    newSlot.innerHTML = `
        <input type="time" name="time_slot_start" value="18:00">
        <span>至</span>
        <input type="time" name="time_slot_end" value="20:00">
        <button type="button" class="btn-remove" onclick="removeTimeSlot(this)">删除</button>
    `;
    container.appendChild(newSlot);
}

// 删除时间段
function removeTimeSlot(btn) {
    btn.parentElement.remove();
}

// 提交规则表单
document.getElementById('ruleForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const ruleData = {
        name: formData.get('name'),
        target_devices: formData.getAll('target_devices'),
        target_types: formData.getAll('target_types'),
        rule_type: formData.get('rule_type'),
        weekdays: formData.getAll('weekdays').map(v => parseInt(v)),
        priority: parseInt(formData.get('priority')) || 0
    };
    
    if (ruleData.rule_type === 'time_limit') {
        ruleData.daily_limit = parseInt(formData.get('daily_limit')) * 60; // 转换为秒
    } else if (ruleData.rule_type === 'time_slot') {
        const starts = formData.getAll('time_slot_start');
        const ends = formData.getAll('time_slot_end');
        ruleData.time_slots = starts.map((start, i) => ({
            start: start,
            end: ends[i] || '23:59'
        }));
    }
    
    try {
        const response = await fetch(`${API_BASE}/rules`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(ruleData)
        });
        
        const result = await response.json();
        
        if (result.success) {
            showSuccess('规则创建成功');
            closeRuleModal();
            loadRules();
        } else {
            showError(result.error || '创建规则失败');
        }
    } catch (error) {
        showError('无法连接到服务器');
    }
});

// 切换规则启用状态
async function toggleRule(ruleId, enabled) {
    try {
        const response = await fetch(`${API_BASE}/rules/${ruleId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ enabled })
        });
        
        const result = await response.json();
        
        if (result.success) {
            showSuccess('规则已更新');
            loadRules();
        } else {
            showError(result.error || '更新失败');
        }
    } catch (error) {
        showError('无法连接到服务器');
    }
}

// 删除规则
async function deleteRule(ruleId) {
    if (!confirm('确定要删除此规则吗？')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/rules/${ruleId}`, {
            method: 'DELETE'
        });
        
        const result = await response.json();
        
        if (result.success) {
            showSuccess('规则已删除');
            loadRules();
        } else {
            showError(result.error || '删除失败');
        }
    } catch (error) {
        showError('无法连接到服务器');
    }
}

// 编辑规则（简化版，实际可以打开模态框编辑）
function editRule(ruleId) {
    alert('编辑功能开发中，请先删除后重新创建');
}

// 更新设备选择下拉框
function updateDeviceSelect(rules) {
    // 可以在这里实现设备选择的更新逻辑
}

// 格式化时间（秒转分钟:秒或小时:分钟）
function formatTime(seconds) {
    if (!seconds) return '0分钟';
    
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    
    if (hours > 0) {
        return `${hours}小时${minutes}分钟`;
    } else {
        return `${minutes}分钟`;
    }
}

// 显示错误消息
function showError(message) {
    alert('错误: ' + message);
}

// 显示成功消息
function showSuccess(message) {
    alert('成功: ' + message);
}

// 点击模态框外部关闭
window.onclick = function(event) {
    const modal = document.getElementById('ruleModal');
    if (event.target == modal) {
        closeRuleModal();
    }
}

