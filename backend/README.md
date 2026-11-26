# 承德本地门户 · 后端 API（recruitment-web-backend）

基于 **Node.js + Express + MySQL** 的服务端，提供企业注册登录、岗位发布与审核、管理员后台、门户信息发布、公开访客接口等功能。

## 环境要求

- **Node.js** 18 或以上
- **MySQL** 8.0 以上，执行仓库根目录的 `sql/schema.sql` 建表（可选 `sql/seed_demo.sql` 导入演示数据）
- 数据库连接在 `.env` 中配置（参考 `.env.example`）

## 代码结构

```
src/
├── app.js                 # 应用装配：安全头 → CORS → 请求体 → 静态资源 → 路由 → 兜底错误
├── server.js              # 启动流程：环境校验 → DB 自检 → 迁移 → 建管理员 → 监听 → 优雅退出
├── config/
│   ├── env.js             # 所有环境变量集中解析 + 启动期校验
│   ├── db.js              # mysql2 连接池 + 慢 SQL 埋点
│   └── categories.js      # 一级 / 二级分类字典
├── middleware/
│   ├── auth.js            # JWT 校验 + 角色守卫（企业 / 管理员 / 个人）
│   ├── errorHandler.js    # 统一错误响应（5xx 不外泄堆栈）
│   ├── requestLogger.js   # 请求日志 + traceId + 慢请求告警
│   └── rateLimit.js       # 登录失败限流（IP + 账号）
├── routes/                # auth / public / company / admin / categories / listings / portalUser
└── utils/                 # 标签、置顶、防重复、敏感词、校验、过期清理等业务单元
```


## 快速开始

### 1. 安装依赖

在项目根目录 `recruitment-web-backend` 下执行：

```bash
npm install
```

### 2. 配置环境变量

复制 `.env.example` 为 `.env`（若仓库中已有 `.env`，可直接修改），至少保证以下项正确：

| 变量 | 说明 |
|------|------|
| `PORT` | 服务端口，默认 `3000` |
| `DB_HOST` / `DB_PORT` / `DB_USER` / `DB_PASSWORD` / `DB_NAME` | MySQL 连接信息 |
| `JWT_SECRET` | JWT 签名密钥，**必填，生产环境务必改为长随机字符串** |
| `JWT_EXPIRES_IN` | Token 有效期，如 `7d` |
| `UPLOAD_DIR` / `UPLOAD_MAX_MB` | 上传目录与单文件大小上限 |
| `PUBLIC_BASE_URL` | 可选，用于拼接对外访问的根地址 |
| `CORS_ORIGINS` | 允许跨域的前端来源，逗号分隔；生产环境必填 |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | 首次启动自动创建的管理员账号 |
| `AUTO_CREATE_ADMIN` | 置为 `false` 可关闭自动建管理员（推荐生产使用） |

### 3. 启动服务

```bash
npm start
```

开发时可用文件监听自动重启：

```bash
npm run dev
```

启动成功后控制台会打印服务地址（默认 `http://localhost:3000`）。首次启动若数据库中尚无管理员，会自动创建默认账号：**用户名 `admin`，密码 `123456`**（角色为管理员）。请在生产环境通过 `ADMIN_PASSWORD` 覆盖，或设置 `AUTO_CREATE_ADMIN=false` 后人工初始化。

### 4. 健康检查（可选）

| 接口 | 用途 | 返回 |
| --- | --- | --- |
| `GET /health` | 存活探针 | `{"ok":true,"ts":...}` |
| `GET /health/ready` | 就绪探针（含数据库连通性） | `{"ok":true,"db":"up"}` |

---

## 业务枚举说明

| 概念 | 取值 | 含义 |
|------|------|------|
| `users.role` | `1` | 企业用户 |
| | `2` | 管理员 |
| `jobs.job_status` | `1` | 招聘中（前端可用绿色标识） |
| | `2` | 招聘结束（红色） |
| `jobs.audit_status` | `0` | 待审核 |
| | `1` | 审核通过（公开接口仅展示此类） |
| | `2` | 审核拒绝 |
| `companies.is_auth` | `0` | 未认证 |
| | `1` | 已认证（**仅认证企业可发布岗位**） |

---

## 使用 Postman 测试接口

下面按「**推荐顺序**」说明，便于你一步步得到 `token`、`company_id`、`job_id` 等变量，并在后续请求中复用。

### 一、在 Postman 中创建环境（Environment）

1. 打开 Postman，点击右上角 **Environments**（或 **环境**）。  
2. 点击 **Create Environment**，命名为例如 `Recruitment Local`。  
3. 添加变量（可先填 Initial Value，再 **Save**）：

| 变量名 | 初始值示例 | 用途 |
|--------|------------|------|
| `baseUrl` | `http://localhost:3000` | 所有请求 URL 前缀 |
| `token_company` | （空） | 企业登录后粘贴 JWT |
| `token_admin` | （空） | 管理员登录后粘贴 JWT |
| `company_id` | （空） | 企业 ID，从接口响应里复制 |
| `job_id` | （空） | 岗位 ID |
| `image_id` | （空） | 岗位图片 ID |

4. 在右上角环境下拉框中 **选中** 刚创建的环境，这样请求里可以用 `{{baseUrl}}` 等变量。

### 二、在 Collection 里统一设置 URL（可选）

1. 新建 **Collection**，名称如「招聘网站 API」。  
2. 进入该 Collection → **Variables** 标签，同样可定义 `baseUrl`，或在每个请求里手写完整地址。  
3. 单个请求的地址建议写成：`{{baseUrl}}/api/...`（需已选择带 `baseUrl` 的环境）。

### 三、需要登录的接口如何带 Token

企业端与管理员接口需要在 **Headers** 中增加：

- **Key**：`Authorization`  
- **Value**：`Bearer {{token_company}}` 或 `Bearer {{token_admin}}`（注意 `Bearer` 后有一个空格）

也可以在 Postman 的 **Authorization** 标签中选择类型 **Bearer Token**，Token 框里只填变量 `{{token_company}}` 或 `{{token_admin}}`（不要重复写 `Bearer` 单词，Postman 会自动加）。

---

## 接口清单与 Postman 操作步骤

以下 URL 均以 `{{baseUrl}}` 为例，即 `http://localhost:3000`。

### 1. 企业注册

- **方法**：`POST`  
- **URL**：`{{baseUrl}}/api/auth/register`  
- **Headers**：`Content-Type: application/json`  
- **Body** → 选 **raw** → **JSON**，例如：

```json
{
  "username": "demo_company",
  "password": "your_password",
  "company_name": "示例科技有限公司",
  "contact_phone": "13800138000",
  "address": "上海市浦东新区示例路1号",
  "intro": "这是一家示例企业。"
}
```

- **操作**：Send 后，将响应中的 `token` 保存到 `token_company`。注册接口**不返回** `company_id`，请接着调用 **「7. 企业：查看资料」** `GET /api/company/profile`（带上该 Token），从响应 `company.company_id` 复制到环境变量 `company_id`；或直接进行下一步「企业登录」从登录响应里取 `company`。

### 2. 企业登录

- **方法**：`POST`  
- **URL**：`{{baseUrl}}/api/auth/login`  
- **Body**：raw JSON，例如：

```json
{
  "username": "demo_company",
  "password": "your_password"
}
```

- **操作**：将响应中的 `token` 写入 `token_company`；将 `company.company_id` 写入 `company_id`（企业登录成功时响应里会带 `company` 对象）。

### 3. 管理员登录

- **方法**：`POST`  
- **URL**：`{{baseUrl}}/api/auth/login`  
- **Body**：

```json
{
  "username": "admin",
  "password": "123456"
}
```

- **操作**：将 `token` 写入环境变量 `token_admin`。

---

### 4. 公开：首页岗位列表（无需 Token）

- **方法**：`GET`  
- **URL**：`{{baseUrl}}/api/public/jobs/home`  
- **说明**：仅返回**审核通过**的岗位，最多 10 条。

### 5. 公开：岗位详情（无需 Token）

- **方法**：`GET`  
- **URL**：`{{baseUrl}}/api/public/jobs/{{job_id}}`  
- **说明**：`job_id` 为路径中的数字；仅能通过**已审核通过**的岗位 ID 访问。

### 6. 公开：企业主页（无需 Token）

- **方法**：`GET`  
- **URL**：`{{baseUrl}}/api/public/companies/{{company_id}}`  
- **说明**：将 `{{company_id}}` 换成实际企业 ID，或通过环境变量引用。

---

### 7. 企业：查看 / 更新资料

- **GET** `{{baseUrl}}/api/company/profile`  
  - **Authorization**：Bearer `{{token_company}}`  
- **PUT** `{{baseUrl}}/api/company/profile`  
  - **Authorization**：Bearer `{{token_company}}`  
  - **Body** raw JSON（按需填写，未传的字段会按接口逻辑保留原值），例如：

```json
{
  "company_name": "示例科技有限公司",
  "contact_phone": "13800138000",
  "address": "上海市浦东新区示例路1号",
  "intro": "更新后的简介"
}
```

### 8. 企业：提交认证申请

- **方法**：`POST`  
- **URL**：`{{baseUrl}}/api/company/certification-request`  
- **Authorization**：Bearer `{{token_company}}`  
- **Body**：可为空；实际「通过认证」需管理员在后台把该企业 `is_auth` 设为 `1`（见下文管理员接口）。

### 9. 管理员：通过企业认证（测试发布岗位前必做）

- **方法**：`PUT`  
- **URL**：`{{baseUrl}}/api/admin/companies/{{company_id}}/certify`  
- **Authorization**：Bearer `{{token_admin}}`  
- **Body** raw JSON：

```json
{
  "is_auth": 1
}
```

### 10. 企业：发布岗位

- **方法**：`POST`  
- **URL**：`{{baseUrl}}/api/company/jobs`  
- **Authorization**：Bearer `{{token_company}}`  
- **前提**：企业 `is_auth` 已为 `1`。  
- **Body** raw JSON：

```json
{
  "job_name": "Node.js 开发工程师",
  "salary": "15K-25K",
  "hire_count": 2,
  "job_address": "上海·张江",
  "job_status": 1,
  "job_detail": "负责后端开发与维护……"
}
```

- **操作**：将响应中 `job.job_id` 保存到环境变量 `job_id`。新建岗位默认 **待审核**。

### 11. 企业：岗位列表 / 详情 / 修改 / 删除

- **GET** `{{baseUrl}}/api/company/jobs` — Bearer `{{token_company}}`  
- **GET** `{{baseUrl}}/api/company/jobs/{{job_id}}` — 含最近一次审核信息与图片列表  
- **PUT** `{{baseUrl}}/api/company/jobs/{{job_id}}` — raw JSON，字段同发布（按需）；修改后会重新变为待审核  
- **DELETE** `{{baseUrl}}/api/company/jobs/{{job_id}}` — 删除本企业岗位  

---

### 12. 管理员：待审核列表 / 全部岗位

- **GET** `{{baseUrl}}/api/admin/jobs/pending` — Bearer `{{token_admin}}`  
- **GET** `{{baseUrl}}/api/admin/jobs` — 全部岗位  
- **GET** `{{baseUrl}}/api/admin/jobs?audit_status=0` — 仅待审核（Query 参数）

### 13. 管理员：审核岗位（通过 / 拒绝）

- **方法**：`POST`  
- **URL**：`{{baseUrl}}/api/admin/jobs/{{job_id}}/audit`  
- **Authorization**：Bearer `{{token_admin}}`  
- **通过** 示例 Body：

```json
{
  "audit_result": 1
}
```

- **拒绝** 示例 Body（**必须**带 `feedback`）：

```json
{
  "audit_result": 2,
  "feedback": "岗位描述不完整，请补充技术要求后重新提交。"
}
```

- **操作**：拒绝后可用企业端 **GET** `.../company/jobs/{{job_id}}` 查看 `last_audit.feedback`。

### 14. 管理员：直接创建已通过审核的岗位

- **方法**：`POST`  
- **URL**：`{{baseUrl}}/api/admin/jobs`  
- **Authorization**：Bearer `{{token_admin}}`  
- **Body**：

```json
{
  "company_id": 1,
  "job_name": "运维工程师",
  "salary": "10K-15K",
  "hire_count": 1,
  "job_address": "北京",
  "job_status": 1,
  "job_detail": "管理员代发的岗位说明"
}
```

将 `company_id` 换成你的测试企业 ID。

### 15. 管理员：删除任意岗位

- **方法**：`DELETE`  
- **URL**：`{{baseUrl}}/api/admin/jobs/{{job_id}}`  
- **Authorization**：Bearer `{{token_admin}}`  

### 16. 管理员：企业列表

- **方法**：`GET`  
- **URL**：`{{baseUrl}}/api/admin/companies`  
- **Authorization**：Bearer `{{token_admin}}`  

---

### 17. 企业：上传岗位图片（1～3 张，累计不超过 3 张）

- **方法**：`POST`  
- **URL**：`{{baseUrl}}/api/company/jobs/{{job_id}}/images`  
- **Authorization**：Bearer `{{token_company}}`  
- **Body**：选 **form-data**  
  - **Key** 类型选 **File**，名称必须为 **`files`**（与后端 `upload.array("files")` 一致）  
  - 可添加多行 `files`，每行选一个图片文件（单次最多 3 个文件）  
- **操作**：在响应 JSON 的 `images` 中取 `image_id` 填入环境变量 `image_id`。

### 18. 企业：删除岗位图片

- **方法**：`DELETE`  
- **URL**：`{{baseUrl}}/api/company/jobs/{{job_id}}/images/{{image_id}}`  
- **Authorization**：Bearer `{{token_company}}`  

---

## Postman 测试流程小结（推荐顺序）

1. `POST /api/auth/register` 注册企业 → 保存 `token_company`（或下一步登录再保存）。  
2. `POST /api/auth/login`（企业）→ 保存 `token_company`、`company_id`。  
3. `POST /api/auth/login`（admin / 123456）→ 保存 `token_admin`。  
4. `PUT /api/admin/companies/{{company_id}}/certify` 设置 `is_auth: 1`。  
5. `POST /api/company/jobs` 发布岗位 → 保存 `job_id`。  
6. `POST /api/admin/jobs/{{job_id}}/audit` 审核通过（`audit_result: 1`）。  
7. `GET /api/public/jobs/home` 与 `GET /api/public/jobs/{{job_id}}` 验证公开数据。  
8. 可选：`POST .../images` 上传图片 → `GET /api/public/companies/{{company_id}}` 查看企业页与图片。  
9. 测试拒绝流程：再建一岗 → `audit_result: 2` + `feedback` → `GET /api/company/jobs/{{job_id}}` 查看反馈。

---

## 常见问题

- **401 未登录 / 令牌无效**：检查是否选中环境、Header 是否为 `Bearer <token>`、Token 是否过期。  
- **403 需企业账号 / 需管理员**：登录账号角色与接口不匹配。  
- **403 需完成企业认证**：先由管理员将该企业 `is_auth` 设为 `1`。  
- **上传失败**：确认 Body 为 **form-data**，字段名为 **`files`**，且为图片类型（jpeg/png/gif/webp），单文件不宜过大（默认限制约 5MB）。  
- **数据库连接失败**：确认 MySQL 已启动，`.env` 中库名、账号密码与本地一致。

---

## 脚本说明

| 命令 | 说明 |
|------|------|
| `npm start` | 启动服务 |
| `npm run dev` | 使用 `node --watch` 开发模式启动 |
