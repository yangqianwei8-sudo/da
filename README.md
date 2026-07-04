## 维海科技档案管理系统

本项目用于支撑维海科技档案管理体系的建设，实现档案的标准化、流程化、电子化管理。项目采用前后端分离的技术架构，围绕“档案全生命周期管理”提供核心能力。

### 技术栈概览

- 前端：React + TypeScript + Vite + Ant Design，支持现代组件化开发与高效构建。
- 后端：Node.js + Express + TypeScript，结合 Prisma + SQLite（可替换为 MySQL/PostgreSQL）实现数据持久化。
- 认证与安全：计划集成 JWT 鉴权、RBAC 权限控制、操作日志审计等能力。
- 运维：使用 pnpm 作为包管理器（亦兼容 npm/yarn），通过 `.env` 配置环境变量。

### 项目结构（规划）

```
├── backend
│   ├── src
│   │   ├── app.ts              # Express 应用入口
│   │   ├── server.ts           # 启动脚本
│   │   ├── routes              # 路由定义
│   │   ├── controllers         # 控制器逻辑
│   │   ├── services            # 业务服务层
│   │   ├── repositories        # 数据访问层（基于 Prisma）
│   │   └── middleware          # 权限、日志等中间件
│   ├── prisma
│   │   └── schema.prisma       # 数据模型定义
│   ├── package.json
│   └── tsconfig.json
├── frontend
│   ├── src
│   │   ├── pages               # 页面（登录、档案目录、归档、借阅、统计等）
│   │   ├── components          # 通用组件
│   │   ├── services            # 调用后端 API
│   │   └── store               # 状态管理（Redux Toolkit 或 Zustand）
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
└── README.md
```

### 主要功能规划

- 档案目录与检索：多维分类、全文检索、档案详情展示。
- 档案归档管理：在线提交流程、审核、编号、纸质移交登记。
- 借阅审批：多级审批、借出登记、到期提醒、归还确认。
- 鉴定/移交/销毁：保管期限提醒、鉴定流程、销毁记录。
- 统计分析：归档率、借阅率、密级分布等数据看板。
- 系统管理：用户角色、权限策略、字典维护、日志审计。
- 借阅流程：在线申请、审批、状态追踪、借阅管理看板。
- 文件存储：本地化文件仓储封装，待接入档案版本上传与受控下载。

### 快速开始（待实现）

1. **安装依赖**
   ```bash
   pnpm install
   pnpm --filter backend install
   pnpm --filter frontend install
   ```
2. **环境配置**
   - 在 `backend/.env` 中配置数据库、JWT 密钥等参数。
   - 在 `frontend/.env` 中配置后端 API 地址。
   - 若需自定义文件存储目录或上传限制，可设置 `FILE_STORAGE_ROOT`、`FILE_UPLOAD_MAX_SIZE_MB`。
3. **数据库初始化**
   ```bash
   pnpm --filter backend prisma migrate dev
   pnpm --filter backend prisma db seed
   ```
4. **启动项目**
   ```bash
   pnpm --filter backend dev
   pnpm --filter frontend dev
   ```
5. **默认账号**
   - 管理员：`admin`
   - 密码：`admin123`

> 注意：当前仓库处于初始化阶段，文件将陆续补充。请关注 `docs/` 目录获取详细设计与操作指南。


