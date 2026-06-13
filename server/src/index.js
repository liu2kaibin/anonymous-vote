import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { authMiddleware, adminMiddleware } from './middleware/auth.js'
import { hashOpenId } from './utils/hash.js'
import { activityRoutes } from './routes/activities.js'
import { voteRoutes } from './routes/votes.js'
import { feedbackRoutes } from './routes/feedback.js'
import { adminRoutes } from './routes/admin.js'
import { authRoutes } from './routes/auth.js'

const app = new Hono()

// 全局中间件
app.use('*', cors({
  origin: '*',
  allowMethods: ['GET', 'POST', 'PATCH', 'DELETE'],
  allowHeaders: ['Content-Type', 'Authorization'],
}))

// 挂载路由
app.route('/api/auth', authRoutes)
app.route('/api/activities', activityRoutes)
app.route('/api/activities', voteRoutes)
app.route('/api/activities', feedbackRoutes)
app.route('/api/admin', adminRoutes)

// 健康检查
app.get('/api/health', (c) => c.json({ status: 'ok', timestamp: new Date().toISOString() }))

export default app
