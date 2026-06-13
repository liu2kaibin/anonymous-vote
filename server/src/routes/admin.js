import { Hono } from 'hono'
import { authMiddleware, adminMiddleware } from '../middleware/auth.js'

const adminRoutes = new Hono()

// 所有管理员路由都需要鉴权 + 管理员角色
adminRoutes.use('*', authMiddleware, adminMiddleware)

/**
 * GET /api/admin/activities
 * 获取所有活动（管理员视角，含所有状态）
 */
adminRoutes.get('/activities', async (c) => {
  const db = c.env.DB

  const activities = await db.prepare(
    `SELECT a.*,
       (SELECT COUNT(*) FROM vote_records WHERE activity_id = a.id) as vote_count,
       (SELECT COUNT(*) FROM feedback WHERE activity_id = a.id) as feedback_count
     FROM activities a
     ORDER BY a.created_at DESC`
  ).all()

  return c.json({ data: activities.results })
})

/**
 * GET /api/admin/activities/:id
 * 管理员查看活动详情（含所有数据）
 */
adminRoutes.get('/activities/:id', async (c) => {
  const db = c.env.DB
  const id = c.req.param('id')

  const activity = await db.prepare(
    'SELECT * FROM activities WHERE id = ?'
  ).bind(id).first()

  if (!activity) {
    return c.json({ error: '活动不存在' }, 404)
  }

  const result = { activity }

  if (activity.type === 'vote') {
    const options = await db.prepare(
      `SELECT vo.id, vo.content, vo.sort_order,
         COALESCE(vc.vote_count, 0) as vote_count
       FROM vote_options vo
       LEFT JOIN (
         SELECT option_id, COUNT(*) as vote_count
         FROM vote_records WHERE activity_id = ?
         GROUP BY option_id
       ) vc ON vo.id = vc.option_id
       WHERE vo.activity_id = ?
       ORDER BY vo.sort_order`
    ).bind(id, id).all()
    result.options = options.results
  }

  if (activity.type === 'feedback') {
    const feedbackData = await db.prepare(
      'SELECT content, created_at FROM feedback WHERE activity_id = ? ORDER BY created_at'
    ).bind(id).all()
    result.feedback = feedbackData.results
  }

  return c.json({ data: result })
})

/**
 * DELETE /api/admin/activities/:id
 * 删除活动
 */
adminRoutes.delete('/activities/:id', async (c) => {
  const db = c.env.DB
  const id = c.req.param('id')

  await db.prepare('DELETE FROM activities WHERE id = ?').bind(id).run()

  return c.json({ data: { success: true } })
})

export { adminRoutes }
