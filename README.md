# 承德本地门户 · recruitment_website

> 面向本地城市的「招聘求职 + 本地生活信息」双业务线全栈平台。
> 企业发布岗位、个人发布求职与二手/服务信息，全部经管理员人工审核后展示。

<p>
  <img alt="Vue" src="https://img.shields.io/badge/Vue-3.5-42b883?logo=vuedotjs&logoColor=white" />
  <img alt="Vite" src="https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white" />
  <img alt="Node" src="https://img.shields.io/badge/Node.js-18%2B-339933?logo=nodedotjs&logoColor=white" />
  <img alt="Express" src="https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white" />
  <img alt="MySQL" src="https://img.shields.io/badge/MySQL-8.0-4479a1?logo=mysql&logoColor=white" />
  <img alt="License" src="https://img.shields.io/badge/license-MIT-blue" />
</p>

---

## 一、项目简介

`recruitment_website` 是一个可直接跑起来的**同城招聘 + 生活信息**平台，包含三端：

| 端 | 访问路径 | 使用者 | 能做什么 |
| --- | --- | --- | --- |
| 前台门户 | `/` | 访客 / 求职者 | 浏览首页精选、按分类筛选、关键词搜索、查看岗位与信息详情、查看企业主页 |
| 企业工作台 | `/company` | 企业账号 | 维护企业资料、发布岗位、上传配图、岗位置顶、查看审核结果与剩余展示时间 |
| 管理后台 | `/admin` | 平台管理员 | 审核岗位与门户信息、企业认证、代发岗位、标签/站点配置、处理客服留言 |
| 个人中心 | `/user` | 个人账号 | 发布求职与生活信息、我的发布、我的收藏、账号设置 |

业务主线：**注册 → 提交内容 → 人工审核 → 公开展示 → 30 天自动过期**。

---

## 二、功能效果展示

### 1. 首页：门户聚合入口

首页把「搜索 + 快速导航 + 全部分类 + 最新岗位 + 最新信息」放在同一屏，分类按一级类目分组折叠，67 个二级类目可直达对应栏目。

![首页](docs/screenshots/01-home.png)

### 2. 招聘频道：多维筛选 + 分页列表

支持大类 / 细分 / 类型（招聘·求职）组合筛选，岗位卡片展示薪资、名额、地点、企业、联系电话与标签，置顶岗位优先排序。

![招聘频道](docs/screenshots/02-recruitment.png)

### 3. 岗位详情

招聘方与求职方的详情页共用一套模板：求职信息展示发布者昵称与联系方式，招聘信息展示企业信息条（可点击拨号）。

![岗位详情](docs/screenshots/03-job-detail.png)

### 4. 全站搜索

一次请求同时检索「岗位」与「门户信息」两类数据，返回分组结果与命中数量。

![全站搜索](docs/screenshots/04-search.png)

### 5. 信息详情（二手 / 房屋 / 服务）

![信息详情](docs/screenshots/05-listing-detail.png)

### 6. 发布入口与登录

![发布入口](docs/screenshots/06-publish.png)

![用户登录](docs/screenshots/07-user-login.png)

### 7. 企业工作台

「我的发布」把招聘岗位与门户信息分成两个区块，岗位行内展示剩余展示时间、招聘状态、审核状态，并提供公开页 / 编辑 / 配图 / 删除操作。

![企业工作台](docs/screenshots/08-company-posts.png)

![企业发布岗位](docs/screenshots/09-company-job-new.png)

### 8. 管理后台

审核中心用标签页聚合「待审核 / 已审核 / 全部岗位」，同一张表里同时处理岗位审核、门户信息审核与客服留言。

![审核中心](docs/screenshots/10-admin-reviews.png)

![企业管理](docs/screenshots/11-admin-companies.png)

![站点设置](docs/screenshots/12-admin-settings.png)

![管理员登录](docs/screenshots/14-admin-login.png)

### 9. 移动端适配

导航折叠为汉堡菜单，分类卡与岗位卡改为单列流式布局。

<img src="docs/screenshots/13-mobile-home.png" alt="移动端首页" width="360" />

---

## 三、技术架构

```
┌─────────────────────────────┐        ┌──────────────────────────────┐
│  frontend  Vue 3 + Vite     │        │  backend  Node 18 + Express  │
│  ├─ Vue Router 4（路由级懒加载）│  HTTP  │  ├─ config/env   统一配置校验   │
│  ├─ Axios 三套实例             │◄──────►│  ├─ middleware   日志/鉴权/限流 │
│  │   public / company / admin │  JSON  │  ├─ routes       8 组业务路由   │
│  ├─ 设计令牌 style.css        │        │  └─ utils        业务服务单元   │
│  └─ 分包：vue-vendor / axios  │        └───────────┬──────────────────┘
└─────────────────────────────┘                    │ mysql2 连接池
                                                   ▼
                                      ┌──────────────────────────┐
                                      │  MySQL 8  recruitment_web │
                                      │  18 张表（招聘 + 门户）    │
                                      └──────────────────────────┘
```

- **认证**：JWT（Bearer），三套 Token 隔离 —— `company_token` / `admin_token` / `user_token`，前端按会话类型选择实例自动注入，公开接口强制剥离 `Authorization`。
- **上传**：Multer 本地磁盘，每岗最多 3 张、单文件 5MB、类型白名单，静态资源 7 天强缓存。
- **审核**：岗位与信息各自独立审核表（`job_audits` / `listing_audits`），一内容一条记录，重复审核覆盖。
- **过期**：岗位发布满 30 天由 `purgeExpiredJobs` 清理，访问列表时惰性触发（可平滑替换为定时任务）。

### 目录结构

```
recruitment_website/
├── backend/                 # Express API
│   ├── src/
│   │   ├── app.js           # 应用装配：安全头 / CORS / 静态资源 / 路由挂载
│   │   ├── server.js        # 启动：环境校验 → 迁移 → 建管理员 → 监听 → 优雅退出
│   │   ├── config/          # env 集中配置、数据库连接池、分类字典
│   │   ├── middleware/      # auth / errorHandler / requestLogger / rateLimit
│   │   ├── routes/          # auth public company admin categories listings portalUser
│   │   └── utils/           # 标签、置顶、防刷、敏感词、校验等业务单元
│   └── .env.example
├── frontend/                # Vue 3 SPA
│   ├── src/
│   │   ├── api/             # http 实例与各端 API
│   │   ├── components/      # 徽章、返回按钮、客服弹窗等通用组件
│   │   ├── layouts/         # Main / Company / Admin 三套布局
│   │   ├── views/           # 门户、企业端、管理端、个人中心
│   │   ├── router/          # 路由表 + 登录守卫 + 标题/滚动行为
│   │   └── style.css        # 设计令牌（色板、圆角、阴影、动效）
│   └── vite.config.js       # 代理 / 别名 / 产物分包
├── sql/
│   ├── schema.sql           # 全量建表（utf8mb4，含索引与外键）
│   ├── seed_demo.sql        # 演示数据（承德本地示例，可直接体验）
│   └── migration_portal.sql # 存量库增量迁移
└── docs/
    ├── 启动说明.txt          # 安装、启动、排错、生产部署完整手册
    ├── 使用说明.txt          # 三类角色的业务操作说明
    └── screenshots/         # 本文档所用效果图
```

---

## 四、快速开始

> 首次安装、日常启动、常见报错排查、生产部署的完整版本见 **[docs/启动说明.txt](docs/启动说明.txt)**，下面是最短路径。

### 0. 环境要求

- Node.js ≥ 18
- MySQL ≥ 8.0（`utf8mb4`）

### 1. 初始化数据库

```bash
mysql -u root -p < sql/schema.sql      # 建库建表
mysql -u root -p < sql/seed_demo.sql   # 可选：导入演示数据
```

### 2. 启动后端

```bash
cd backend
npm install
cp .env.example .env      # Windows: copy .env.example .env
# 修改 .env 中的 DB_PASSWORD、JWT_SECRET
npm run dev               # http://localhost:3000
```

健康检查：`GET /health`（存活）、`GET /health/ready`（含数据库连通性）。

### 3. 启动前端

```bash
cd frontend
npm install
npm run dev               # http://localhost:5173
```

开发环境前端通过 Vite 代理 `/api`、`/uploads` 到 `127.0.0.1:3000`，无需处理跨域。

### 4. 演示账号

| 角色 | 账号 | 密码 | 入口 |
| --- | --- | --- | --- |
| 管理员 | `admin` | `123456` | `/admin/login` |
| 企业（已认证） | `chengde_lvyou` | `123456` | `/company/login` |
| 个人 | `zhang_san` | `123456` | `/login` |

> 生产环境请务必修改默认密码：`ADMIN_PASSWORD` 环境变量可指定首次初始化的管理员密码，或设置 `AUTO_CREATE_ADMIN=false` 后人工初始化。

---

## 五、核心 API 一览

| 分组 | 方法与路径 | 说明 |
| --- | --- | --- |
| 认证 | `POST /api/auth/register` / `register-personal` / `login` | 企业注册、个人注册、统一登录（带失败限流） |
| 公开 | `GET /api/public/portal/home` | 首页聚合（最新岗位、最新信息、热门分类、客服信息） |
| 公开 | `GET /api/public/jobs/home` | 岗位列表（分页 / 关键词 / 分类 / 类型筛选） |
| 公开 | `GET /api/public/jobs/:id` | 岗位详情（含标签、配图） |
| 公开 | `GET /api/public/companies/:id` | 企业主页（含在招岗位，配图批量查询） |
| 公开 | `GET /api/public/portal/search` | 全站搜索（岗位 + 信息） |
| 企业 | `GET/PUT /api/company/profile` | 企业资料 |
| 企业 | `POST /api/company/jobs`、`PUT/DELETE /api/company/jobs/:id` | 岗位增删改 |
| 企业 | `POST /api/company/jobs/:id/images` | 岗位配图（≤3 张） |
| 管理 | `GET /api/admin/jobs/pending`、`POST /api/admin/jobs/:id/audit` | 待审列表、审核 |
| 管理 | `PUT /api/admin/companies/:id/certify` | 企业认证 / 取消认证 |
| 门户 | `POST /api/portal/listings`、`GET /api/portal/listings/mine/list` | 信息发布、我的信息 |
| 门户 | `GET/POST/DELETE /api/portal/user/favorites` | 收藏 |
| 系统 | `GET /health`、`GET /health/ready` | 存活 / 就绪探针 |

统一约定：

```json
// 成功
{ "list": [], "total": 0, "page": 1, "pageSize": 10 }
// 失败
{ "message": "岗位不存在或未通过审核", "code": "NOT_FOUND" }
```

---

## 六、本次优化说明

### 后端

| 项 | 优化前 | 优化后 |
| --- | --- | --- |
| 配置管理 | 各文件散落 `process.env`，缺 `JWT_SECRET` 才在运行时才发现 | `config/env.js` 集中解析 + 启动期校验（fail fast），弱密钥/默认密码告警 |
| 错误处理 | 每个路由 `catch` 后把 `e.message` 直接返回前端 | 统一 `HttpError` + `errorHandler`：4xx 返回业务文案，5xx 只返回通用提示并附 `traceId` |
| 异步异常 | 未捕获的 async 异常可能导致进程退出 | `asyncHandler` 包装，统一转交错误中间件 |
| 安全响应头 | 无 | `X-Content-Type-Options` / `X-Frame-Options` / `Referrer-Policy` / 生产 HSTS |
| CORS | `cors()` 全开 | 生产按 `CORS_ORIGINS` 白名单，开发放开便于内网穿透 |
| 登录安全 | 无任何限制，可暴力破解 | IP + 账号维度失败限流（默认 10 次 / 10 分钟），密码长度校验 |
| 请求体 | 无大小限制 | 默认 1MB，防止超大 JSON 占用内存 |
| N+1 查询 | 列表逐行查标签、企业主页逐岗查配图 | 改为 `IN (?)` 批量查询 + 内存分组 |
| 搜索 | `LIKE '%关键词%'` 未转义通配符 | `escapeLike` 转义 `% _ \`，关键词长度截断 |
| 可观测性 | 无日志 | 请求日志 + `traceId` + 慢请求/慢 SQL 阈值告警 |
| 启动/退出 | 直接 `listen`，端口占用无提示 | 启动自检（DB 连通 + 迁移 + 建管理员），`SIGINT/SIGTERM` 优雅退出，端口占用友好提示 |

### 前端

| 项 | 优化前 | 优化后 |
| --- | --- | --- |
| 请求层 | 无超时；网络错误提示为 `Network Error`；401 处理分散在各 API 文件 | 15s 超时、错误对象归一化（`status` / `code` / `traceId`）、三套实例统一 401 清理逻辑 |
| 门户会话 | `portalApi.js` 重复创建 axios 实例并叠加拦截器 | 复用 `http.js` 的 `portalHttp`，拦截器只注册一次 |
| 构建产物 | 单一 bundle | `vue-vendor` / `axios` / 各页面独立 chunk，首屏与业务更新解耦 |
| 路由 | 无 404 兜底，未知路径白屏 | `NotFoundView` 兜底页 + `scrollBehavior`（前进后退恢复位置）+ 路由级 `document.title` |
| 元信息 | `<title>招聘网</title>` 无描述 | 标题/描述/OG 标签，利于分享与 SEO |
| 静态资源 | `src/assets` 残留未引用的 `hero.png`、`vite.svg`、`vue.svg` | 已清理 |

### 数据库

原 `recruitment_web.sql` 为 **UTF-16 编码的 mysqldump，且中文注释在导出时已损坏**（直接导入会报 `ERROR 1064` 语法错误）。本次改为：

- `sql/schema.sql`：重建为 UTF-8 全量脚本，补齐 `utf8mb4` 排序规则、外键命名规范；
- 新增组合索引 `idx_public_list (audit_status, job_status, listing_type, create_time)`，首页列表与搜索不再全表扫描；
- `sql/seed_demo.sql`：可重复执行的演示数据，`DELETE` 替代 `TRUNCATE` 规避外键限制。

---

## 七、生产部署建议

1. **反向代理**：Nginx 托管 `frontend/dist`，`/api` 与 `/uploads` 转发到 Node（`app.set('trust proxy', 1)` 已开启，限流能取到真实 IP）。
2. **前端构建**：`npm run build` 前在 `.env.production` 指定 `VITE_API_BASE_URL`（留空则走同源）。
3. **进程守护**：`pm2 start src/server.js --name recruitment-api`，或交给 systemd / Docker。
4. **必改项**：`JWT_SECRET`（≥32 位随机）、`ADMIN_PASSWORD`、`CORS_ORIGINS`、数据库账号改为最小权限用户。
5. **图片存储**：流量上来后把 `uploads` 换成对象存储（OSS/COS），只需改上传与静态资源两处。
6. **定时清理**：将 `purgeExpiredJobs` 迁移到系统 crontab 或 `node-cron`，避免依赖访问触发。

---

## 八、后续迭代方向

- [ ] 审核结果站内信 / 短信通知
- [ ] 岗位浏览量与投递量统计看板
- [ ] 图片上云（OSS）与 CDN 加速
- [ ] 按城市的多租户化（目前城市名硬编码在文案与分类字典中）
- [ ] 接口自动化测试（Jest + Supertest）与 E2E（Playwright）
- [ ] Docker Compose 一键拉起（MySQL + API + Nginx）

---

## 九、License

MIT
