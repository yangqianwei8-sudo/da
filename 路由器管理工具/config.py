"""
路由器管理工具配置文件
"""
import os
from dotenv import load_dotenv

load_dotenv()

class Config:
    """应用配置"""
    # Flask配置
    SECRET_KEY = os.getenv('SECRET_KEY', 'your-secret-key-here-change-in-production')
    DEBUG = os.getenv('DEBUG', 'False').lower() == 'true'
    HOST = os.getenv('HOST', '0.0.0.0')
    PORT = int(os.getenv('PORT', 5000))
    
    # 路由器默认配置
    ROUTER_IP = os.getenv('ROUTER_IP', '192.168.1.1')
    ROUTER_USERNAME = os.getenv('ROUTER_USERNAME', 'admin')
    ROUTER_PASSWORD = os.getenv('ROUTER_PASSWORD', 'admin')
    ROUTER_TYPE = os.getenv('ROUTER_TYPE', 'generic')  # generic, tplink, huawei, xiaomi, etc.
    
    # 连接超时设置
    CONNECTION_TIMEOUT = int(os.getenv('CONNECTION_TIMEOUT', 10))
    SSH_PORT = int(os.getenv('SSH_PORT', 22))
    HTTP_PORT = int(os.getenv('HTTP_PORT', 80))
    
    # 数据存储
    DATA_DIR = os.getenv('DATA_DIR', './data')
    
    @staticmethod
    def init_app(app):
        """初始化应用配置"""
        # 创建数据目录
        os.makedirs(Config.DATA_DIR, exist_ok=True)

