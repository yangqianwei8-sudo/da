# 推送到 GitHub 说明

仓库地址：https://github.com/yangqianwei8-sudo/da

本地 Git 已初始化并完成首次提交（242 个文件），**只差推送到 GitHub**。

## 原因

DevBox 服务器上的 SSH 公钥尚未添加到您的 GitHub 账号，因此出现 `Permission denied (publickey)`。

## 操作步骤（约 1 分钟）

### 1. 复制下面这段公钥（整行）

```
ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIJjs+S+mIcN4SpupRaMutTDDTMuA78E5RG59KB4K/JZt devuser@example.com
```

### 2. 添加到 GitHub

打开 [SSH Keys 设置页](https://github.com/settings/keys) → **New SSH key**

- Title：`Sealos DevBox`（随意）
- Key：粘贴上面的公钥
- 保存

### 3. 在 DevBox 终端执行推送

```bash
cd /home/devbox/project
git push -u origin main
```

或在 Cursor 里对我说：**「已添加 SSH key，请推送」**，我会代为执行。

## 本机克隆（推送成功后）

```bash
git clone git@github.com:yangqianwei8-sudo/da.git
cd da
# 后端
cd backend && cp .env.example .env   # 填入数据库配置
pnpm install && pnpm exec prisma migrate deploy && pnpm exec prisma db seed
# 前端
cd ../frontend && pnpm install && pnpm dev
```

## 说明

- `.env`（含数据库密码）**未提交**，请在本机用 `.env.example` 自行配置
- `node_modules` 未提交，克隆后需 `pnpm install`
