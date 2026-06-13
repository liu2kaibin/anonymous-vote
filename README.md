# 匿名投票与反馈收集

一个微信小程序，支持匿名投票和反馈收集。管理员可以创建活动、查看详细数据、控制结果公布时机。

## 功能特性

- **匿名投票** - 支持单选/多选，投票内容对非管理员完全匿名
- **匿名反馈** - 参与者可以自由提交文字反馈，身份不会被关联
- **权限控制** - 只有管理员或指定人员可以查看投票/反馈详情
- **结果公布** - 管理员选择适当时机公布结果，公布后所有用户可见
- **状态管理** - 活动支持 draft → active → closed → published 四种状态

## 技术栈

- **前端**: uni-app (Vue 3 + Vite) 微信小程序
- **后端**: Cloudflare Workers (Hono 框架)
- **数据库**: Cloudflare D1 (SQLite)
- **CI/CD**: GitHub Actions

## 项目结构

```
anonymous-vote/
├── miniprogram/          # uni-app 小程序前端
│   ├── pages/            # 页面
│   │   ├── home/         # 活动列表（首页）
│   │   ├── vote/         # 投票页面
│   │   ├── feedback/     # 反馈提交
│   │   ├── result/       # 结果统计
│   │   └── admin/        # 管理后台
│   ├── components/       # 公共组件
│   ├── utils/            # 工具函数
│   └── static/           # 静态资源
├── server/               # Cloudflare Workers 后端
│   ├── src/
│   │   ├── routes/       # API 路由
│   │   ├── middleware/    # 鉴权中间件
│   │   └── utils/        # 工具函数
│   ├── migrations/       # 数据库迁移
│   └── wrangler.toml     # Workers 配置
└── .github/              # GitHub Actions
```

## 快速开始

### 后端部署

```bash
cd server
npm install

# 创建 D1 数据库
npx wrangler d1 create anonymous-vote-db

# 将返回的 database_id 填入 wrangler.toml

# 执行数据库迁移
npm run db:migrate

# 设置管理员口令
npx wrangler d1 execute anonymous-vote-db --command "INSERT INTO admin_codes (code, description) VALUES ('your-secret-code', '默认管理员')"

# 部署
npm run deploy
```

### 前端开发

```bash
cd miniprogram
npm install

# 使用 HBuilderX 或 CLI 运行
# 将 server 部署后的地址填入 utils/api.js 的 baseUrl
```

## API 接口

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/auth/login | 登录（微信/管理员口令） |
| GET | /api/activities | 获取活动列表 |
| GET | /api/activities/:id | 获取活动详情 |
| POST | /api/activities | 创建活动（管理员） |
| PATCH | /api/activities/:id | 更新活动状态（管理员） |
| POST | /api/activities/:id/vote | 提交投票 |
| POST | /api/activities/:id/feedback | 提交反馈 |
| GET | /api/activities/:id/result | 获取结果（公布后可见） |
| POST | /api/activities/:id/publish | 公布结果（管理员） |
| GET | /api/admin/activities | 管理员 - 所有活动 |
| GET | /api/admin/activities/:id | 管理员 - 活动详情 |
| DELETE | /api/admin/activities/:id | 管理员 - 删除活动 |

## 许可证

MIT
