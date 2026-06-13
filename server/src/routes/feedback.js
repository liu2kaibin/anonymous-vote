import { Hono } from 'hono'
import { authMiddleware } from '../middleware/auth.js'
import { hashOpenId } from '../utils/hash.js'

const feedbackRoutes = new Hono()

/**
 * POST /api/activities/:id/feedback
 * 提交匿名反馈
 */
feedbackRoutes.post('/:id/feedback', authMiddleware, async (c) => {
  const db = c.env.DB
  const user = c.get('user')
  const activityId = c.req.param('id')
  const body = await c.req.json()
  const { content } = body

  if (!content || !content.trim()) {
    return c.json({ error: '反馈内容不能为空' }, 400)
  }

  // 验证活动
  const activity = await db.prepare(
    'SELECT * FROM activities WHERE id = ? AND type = ? AND status = ?'
  ).bind(activityId, 'feedback', 'active').first()

  if (!activity) {
    return c.json({ error: '活动不存在或已截止' }, 400)
  }

  const userHash = await hashOpenId(user.openid)

  // 检查是否已提交
  const existing = await db.prepare(
    'SELECT id FROM feedback WHERE activity_id = ? AND user_hash = ?'
  ).bind(activityId, userHash).first()

  if (existing) {
    return c.json({ error: '已提交过反馈' }, 400)
  }

  await db.prepare(
    'INSERT INTO feedback (activity_id, content, user_hash) VALUES (?, ?, ?)'
  ).bind(activityId, content.trim(), userHash).run()

  return c.json({ data: { success: true } })
})

/**
 * GET /api/activities/:id/feedback
 * 获取反馈列表（仅公布后或管理员可见）
 */
feedbackRoutes.get('/:id/feedback', async (c) => {
  const db = c.env.DB
  const activityId = c.req.param('id')

  const activity = await db.prepare(
    'SELECT * FROM activities WHERE id = ?'
  ).bind(activityId).first()

  if (!activity) {
    return c.json({ error: '活动不存在' }, 404)
  }

  const user = c.get('user')
  if (activity.status !== 'published' && (!user || user.role !== 'admin')) {
    return c.json({ error: '结果尚未公布' }, 403)
  }

  const feedbackData = await db.prepare(
    'SELECT content, created_at FROM feedback WHERE activity_id = ? ORDER BY created_at'
  ).bind(activityId).all()

  return c.json({ data: feedbackData.results })
})

export { feedbackRoutes }
