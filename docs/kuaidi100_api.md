# 快递100 API 调用信息与授权号

## 概述

快递100提供多种API接口，方便开发者集成物流查询和管理功能。本文档记录快递100 API的调用信息和授权方式。

## 获取授权信息

### 1. 注册账号
- 访问快递100官网：https://www.kuaidi100.com/
- 注册企业账号（个人账号也可使用，但功能可能受限）

### 2. 申请API权限
- 登录企业管理后台
- 申请所需的API服务，包括：
  - 实时查询接口
  - 信息推送服务
  - 电子面单接口
  - 其他增值服务

### 3. 获取授权凭证
在企业管理后台的 **API管理** 页面，可以获取以下授权信息：

- **appkey**：应用密钥（用于API调用认证）
- **appsecret**：应用密钥（用于签名验证）
- **customer**：客户编码（部分接口需要）

### 4. 配置安全设置
- **回调URL**：用于接收推送通知的地址
- **IP白名单**：限制API调用的来源IP（提高安全性）

## API调用方式

### 基础信息
- **API地址**：https://poll.kuaidi100.com/poll/query.do
- **请求方式**：POST
- **数据格式**：application/x-www-form-urlencoded 或 JSON

### 实时查询接口示例

#### 请求参数
```javascript
{
  "customer": "您的客户编码",
  "sign": "签名（MD5加密）",
  "param": {
    "com": "快递公司编码",
    "num": "快递单号",
    "phone": "收件人或寄件人手机号（可选）",
    "from": "出发地城市（可选）",
    "to": "目的地城市（可选）",
    "resultv2": "1" // 开启行政区域解析
  }
}
```

#### 签名生成方式
```javascript
// sign = MD5(param + appkey + appsecret)
const sign = md5(param + appkey + appsecret);
```

#### 完整请求示例（Node.js）
```javascript
const crypto = require('crypto');
const axios = require('axios');

async function queryExpress(com, num, phone = '') {
  const appkey = '您的appkey';
  const appsecret = '您的appsecret';
  const customer = '您的客户编码';
  
  const param = JSON.stringify({
    com: com,        // 快递公司编码，如：yuantong, shunfeng, zhongtong
    num: num,        // 快递单号
    phone: phone,    // 手机号（部分快递公司需要）
    resultv2: '1'    // 开启行政区域解析
  });
  
  // 生成签名
  const sign = crypto
    .createHash('md5')
    .update(param + appkey + appsecret)
    .digest('hex')
    .toUpperCase();
  
  // 发送请求
  const response = await axios.post('https://poll.kuaidi100.com/poll/query.do', {
    customer: customer,
    sign: sign,
    param: param
  }, {
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
    }
  });
  
  return response.data;
}
```

### 快递公司编码对照表（常用）

| 快递公司 | 编码 |
|---------|------|
| 圆通速递 | yuantong |
| 申通快递 | shentong |
| 中通快递 | zhongtong |
| 韵达速递 | yunda |
| 顺丰速递 | shunfeng |
| 百世快递 | huitongkuaidi |
| 德邦快递 | debangwuliu |
| 京东物流 | jd |
| 邮政EMS | ems |
| 邮政包裹 | youzhengguonei |

完整编码列表请参考快递100官方文档。

## 响应格式

### 成功响应示例
```json
{
  "message": "ok",
  "nu": "快递单号",
  "ischeck": "1",
  "condition": "F00",
  "com": "yuantong",
  "status": "200",
  "state": "3",
  "data": [
    {
      "time": "2024-01-01 10:00:00",
      "ftime": "2024-01-01 10:00:00",
      "context": "快件已到达【北京分拨中心】",
      "location": "北京市"
    }
  ]
}
```

### 状态码说明
- **state**: 
  - 0: 在途
  - 1: 揽收
  - 2: 疑难
  - 3: 已签收
  - 4: 退签
  - 5: 派件
  - 6: 退回
  - 7: 转投
  - 10: 待清关
  - 11: 清关中
  - 12: 已清关
  - 13: 清关异常
  - 14: 收件人拒签

## 其他接口

### 1. 订阅推送接口
用于订阅快递单号，当有物流更新时，快递100会主动推送信息到指定的回调URL。

### 2. 电子面单接口
用于生成电子面单，支持多家快递公司。

### 3. 寄件下单接口
用于在线下单寄件。

## 注意事项

1. **API调用限制**：
   - 免费版有调用次数限制
   - 企业版提供更高的调用频率和更多功能

2. **安全性**：
   - 妥善保管 `appkey` 和 `appsecret`，不要泄露
   - 建议配置IP白名单
   - 使用HTTPS协议调用API

3. **费用说明**：
   - 部分API服务可能需要付费
   - 具体收费标准可在企业管理后台查看

4. **错误处理**：
   - 注意处理API调用失败的情况
   - 实现重试机制和错误日志记录

## 联系方式

- **API技术支持邮箱**：api@kuaidi100.com
- **官方文档**：https://api.kuaidi100.com/
- **客服电话**：可在官网查询

## 在项目中的使用建议

对于本档案管理系统，可以在以下场景集成快递100 API：

1. **借阅流程**：
   - 当档案需要邮寄借阅时，可以查询快递物流状态
   - 在借阅记录中显示快递跟踪信息

2. **档案移交**：
   - 记录档案移交时的快递单号
   - 自动跟踪移交进度

3. **通知提醒**：
   - 当快递状态更新时，自动通知相关人员
   - 在档案管理系统中显示物流状态

## 环境变量配置示例

建议在 `backend/.env` 中配置：

```env
# 快递100 API配置
KUAIDI100_APPKEY=your_appkey_here
KUAIDI100_APPSECRET=your_appsecret_here
KUAIDI100_CUSTOMER=your_customer_code_here
KUAIDI100_CALLBACK_URL=https://your-domain.com/api/kuaidi100/callback
```

