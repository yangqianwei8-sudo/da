# 项目代码导出说明

## 已生成的压缩包

完整源码包（不含 `node_modules`、不含 `.env` 密钥）：

```
/home/devbox/weihai-archive-20260704.tar.gz
```

## 下载到宿主机

### 方式一：Cursor / IDE 文件树

1. 在左侧文件树打开 `/home/devbox/`
2. 找到 `weihai-archive-20260704.tar.gz`
3. 右键 → **Download**（下载到本机）

### 方式二：本机终端 SCP（需能 SSH 到 devbox）

```bash
scp devbox@<你的服务器地址>:/home/devbox/weihai-archive-20260704.tar.gz ~/Downloads/
```

### 方式三：Sealos DevBox

在 Sealos 控制台进入 DevBox 文件管理，下载 `/home/devbox/weihai-archive-20260704.tar.gz`。

## 解压与运行

```bash
tar -xzf weihai-archive-20260704.tar.gz
cd project

# 后端
cd backend
cp .env.example .env   # 编辑 .env 填入数据库等配置
pnpm install
pnpm exec prisma migrate deploy
pnpm exec prisma db seed
pnpm dev

# 前端（新终端）
cd ../frontend
pnpm install
pnpm dev
```

默认管理员：`admin` / `admin123`

## 说明

- 压缩包**不包含** `node_modules`，解压后需在各目录执行 `pnpm install`
- 压缩包**不包含** `.env`，请用 `backend/.env.example` 自行配置
- 上传的档案附件在 `backend/storage/uploads`，若需一并备份请单独拷贝该目录
