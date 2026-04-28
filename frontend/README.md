# 招聘网前端（Vue 3 + Vite）

与仓库内 `recruitment-web-backend` 配套的 Vue 前端：首页岗位、企业与岗位详情、企业中心、管理后台。

## 开发

```bash
npm install
npm run dev
```

默认开发服务器：`http://localhost:5173`。

开发环境下，Vite 会将 **`/api`** 与 **`/uploads`** 代理到 **`http://127.0.0.1:3000`**，因此需先在本机启动后端（默认端口 3000）。若后端端口不同，请修改 `vite.config.js` 中的 `server.proxy`。

## 生产构建

```bash
npm run build
```

构建前在项目根目录配置 `.env.production`（可参考 `.env.example），设置：

```env
VITE_API_BASE_URL=https://你的后端域名
```

生产环境无 Vite 代理时，接口与图片地址会使用该变量作为前缀。

## 主要路由

| 路径 | 说明 |
|------|------|
| `/` | 首页（公开岗位列表） |
| `/jobs/:jobId` | 岗位详情 |
| `/companies/:companyId` | 企业主页 |
| `/company/login`、`/company/register` | 企业登录/注册 |
| `/company/*` | 企业中心（需企业 Token） |
| `/admin/login` | 管理员登录 |
| `/admin/*` | 管理后台（需管理员 Token） |

## 技术栈

- Vue 3（`<script setup>`）
- Vue Router 4
- Axios
