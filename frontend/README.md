# 承德本地门户 · 前端（Vue 3 + Vite）

与 `backend/` 配套的 SPA：门户首页、招聘频道、信息详情、企业工作台、管理后台、个人中心。

## 开发

```bash
npm install
npm run dev
```

默认开发服务器 `http://localhost:5173`。Vite 会把 `/api` 与 `/uploads` 代理到 `http://127.0.0.1:3000`，因此请先启动后端；后端端口不同时改 `.env.development` 里的 `VITE_PROXY_TARGET`。

如需内网穿透（cpolar 等）调试，把 `VITE_HMR_CLIENT_PORT=443` 打开可修复热更新 WebSocket 连接问题。

## 生产构建

```bash
npm run build
```

构建前配置 `.env.production`：

```env
# 前后端同域部署（Nginx 反代 /api）时留空即可
VITE_API_BASE_URL=
# 跨域部署时填后端根地址，如 https://api.example.com
```

产物位于 `dist/`，直接交给 Nginx / CDN 托管。构建已按 `vue-vendor`、`axios`、页面级 chunk 分包。

## 目录约定

```
src/
├── api/          # http（三套实例 + 统一错误）/ 各端接口封装
├── components/   # 通用组件：状态徽章、标签、客服弹窗、返回按钮
├── layouts/      # MainLayout（门户）/ CompanyLayout / AdminLayout
├── views/        # portal 门户 · company 企业端 · admin 管理端 · user 个人中心
├── router/       # 路由表、登录守卫、标题与滚动行为
└── style.css     # 设计令牌：色板、圆角、阴影、动效
```

## 主要路由

| 路径 | 说明 | 权限 |
| --- | --- | --- |
| `/` | 门户首页 | 公开 |
| `/recruitment` | 招聘求职列表（筛选 + 分页） | 公开 |
| `/jobs/:jobId` | 岗位 / 求职详情 | 公开 |
| `/listings/:listingId` | 门户信息详情 | 公开 |
| `/companies/:companyId` | 企业公开主页 | 公开 |
| `/search` | 全站搜索 | 公开 |
| `/publish`、`/publish/form` | 发布入口与表单 | 登录 |
| `/company/*` | 企业工作台 | 企业 Token |
| `/admin/*` | 管理后台 | 管理员 Token |
| `/user/*` | 个人中心 | 个人 Token |

## 技术栈

Vue 3（`<script setup>`）+ Vue Router 4 + Axios + Vite 8
