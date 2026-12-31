# 📚 我的收藏（Favorites）

一个前后端分离的个人收藏管理系统。可按分类（电影 / 书籍 / 音乐 / 游戏…）收藏喜欢的内容，支持自定义分类、评分、状态、日期、封面和短评。多用户隔离，推 GitHub 前请先配置数据库。

## 技术栈

| 层 | 技术 |
|---|---|
| 前端 | React 19 + Vite + TypeScript |
| 后端 | Node.js + Express 5 + TypeScript（tsx 直接运行） |
| 数据库 | MySQL |
| 鉴权 | JWT + bcrypt |

## 目录结构

```
.
├── client/    # 前端（React + Vite + TS）
├── server/    # 后端（Express + TS + mysql2）
│   ├── schema.sql   # 建库建表脚本
│   └── .env.example # 环境变量模板
└── README.md
```

## 1. 初始化数据库

```bash
# 用 MySQL 客户端执行
mysql -u root -p < server/schema.sql
# 会创建 favorites 库及 users / categories / items 三张表
```

## 2. 配置后端环境变量

```bash
cd server
cp .env.example .env
# 编辑 .env，填入你的 MySQL 账号密码，并把 JWT_SECRET 改成一个随机长字符串
```

`.env` 示例：

```ini
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=favorites
JWT_SECRET=please_use_a_long_random_string
PORT=3000
```

## 3. 启动后端

```bash
cd server
npm install
npm run dev        # 开发模式（tsx watch），API 运行在 http://localhost:3000
```

## 4. 启动前端

另开一个终端：

```bash
cd client
npm install
npm run dev        # 运行在 http://localhost:5173
```

打开 http://localhost:5173，注册账号后即可使用。前端的 `/api` 请求会通过 Vite 代理转发到后端 3000 端口，无需额外配置。

## 功能说明

- **注册 / 登录**：JWT 鉴权，7 天有效；每个用户的数据彼此隔离。
- **自定义分类**：可添加 / 删除任意分类（电影、书籍、音乐、游戏…）。
- **收藏条目**：名称、作者/导演、评分（0–5）、状态（想看/进行中/已完成）、日期、封面 URL、短评。
- **浏览**：按分类筛选或看全部，卡片网格展示。

## API 一览

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | /api/auth/register | 注册，返回 token + user |
| POST | /api/auth/login | 登录，返回 token + user |
| GET | /api/auth/me | 当前用户 |
| GET | /api/categories | 我的分类 |
| POST | /api/categories | 新建分类 |
| DELETE | /api/categories/:id | 删除分类（级联删条目） |
| GET | /api/items?category_id= | 我的收藏（可按分类过滤） |
| POST | /api/items | 新建收藏 |
| PUT | /api/items/:id | 更新收藏 |
| DELETE | /api/items/:id | 删除收藏 |

除 `/api/auth/register` 和 `/api/auth/login` 外，其余接口都需要在请求头带 `Authorization: Bearer <token>`。

## 推送到 GitHub

```bash
cd <项目根目录>
git init
git add .
git commit -m "init: favorites app"
git remote add origin https://github.com/<你的用户名>/<仓库名>.git
git push -u origin main
```

⚠️ 推送前请确认 `server/.env` 已被 git 忽略（见下方 .gitignore），切勿把数据库密码 / JWT_SECRET 提交到公开仓库。
