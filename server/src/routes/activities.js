import { Hono } from 'hono'
import { authMiddleware } from '../middleware/auth.js'

const activityRoutes = new Hono()

/**
 * GET /api/activities
 * 获取所有 active/published 的活动列表（普通用户可见）
 */
activityRoutes.get('/', async (c) => {
  const db = c.env.DB
  const activities = await db.prepare(
    `SELECT id, title, description, type, status, is_anonymous, is_multi_choice, deadline, created_at
     FROM activities
     WHERE status IN ('active', 'published')
     ORDER BY created_at DESC`
  ).all()

  return c.json({ data: activities.results })
})

/**
 * GET /api/activities/:id
 * 获取单个活动详情（含选项和投票状态）
 */
activityRoutes.get('/:id', async (c) => {
  const db = c.env.DB
  const id = c.req.param('id')

  const activity = await db.prepare(
    `SELECT * FROM activities WHERE id = ?`
  ).bind(id).first()

  if (!activity) {
    return c.json({ error: '活动不存在' }, 404)
  }

  let options = []
  let has_voted = false
  let has_submitted = false

  if (activity.type === 'vote') {
    options = (await db.prepare(
      `SELECT id, content, sort_order FROM vote_options WHERE activity_id = ? ORDER BY sort_order`
    ).bind(id).all()).results

    // 如果已公布，带上投票数
    if (activity.status === 'published' || activity.status === 'closed') {
      const voteCounts = await db.prepare(
        `SELECT option_id, COUNT(*) as vote_count FROM vote_records WHERE activity_id = ? GROUP BY option_id`
      ).bind(id).all()

      const countMap = {}
      voteCounts.results.forEach(r => { countMap[r.option_id] = r.vote_count })

      options = options.map(o => ({
        ...o,
        vote_count: countMap[o.id] || 0
      }))
    }

    // 检查是否已投票（需要用户登录信息）
    const user = c.get('user')
    if (user) {
      const { hashOpenId } = await import('../utils/hash.js')
      const userHash = await hashOpenId(user.openid)
      const record = await db.prepare(
        'SELECT id FROM vote_records WHERE activity_id = ? AND user_hash = ? LIMIT 1'
      ).bind(id, userHash).first()
      has_voted = !!record
    }
  }

  if (activity.type === 'feedback') {
    // 检查是否已提交反馈
    const user = c.get('user')
    if (user) {
      const { hashOpenId } = await import('../utils/hash.js')
      const userHash = await hashOpenId(user.openid)
      const record = await db.prepare(
        'SELECT id FROM feedback WHERE activity_id = ? AND user_hash = ? LIMIT 1'
      ).bind(id, userHash).first()
      has_submitted = !!record
    }

    // 公布后返回反馈列表
    if (activity.status === 'published') {
      const feedbackData = await db.prepare(
        'SELECT content, created_at FROM feedback WHERE activity_id = ? ORDER BY created_at'
      ).bind(id).all()
      return c.json({
        data: {
          activity,
          feedback: feedbackData.results,
          has_submitted
        }
      })
    }
  }

  return c.json({
    data: {
      activity,
      options,
      has_voted,
      has_submitted
    }
  })
})

/**
 * POST /api/activities
 * 创建新活动（管理员）
 */
activityRoutes.post('/', authMiddleware, async (c) => {
  const db = c.env.DB
  const user = c.get('user')
  const body = await c.req.json()

  if (user.role !== 'admin') {
    return c.json({ error: '需要管理员权限' }, 403)
  }

  const { title, description, type, is_anonymous, is_multi_choice, deadline, options } = body

  if (!title || !type) {
    return c.json({ error: '标题和类型必填' }, 400)
  }

  const result = await db.prepare(
    `INSERT INTO activities (title, description, type, status, is_anonymous, is_multi_choice, deadline, created_by)
     VALUES (?, ?, ?, 'active', ?, ?, ?, ?)`
  ).bind(
    title, description || '', type,
    is_anonymous ? 1 : 0, is_multi_choice ? 1 : 0,
    deadline || null, user.id
  ).run()

  const activityId = result.meta.last_row_id

  // 如果是投票类型，插入选项
  if (type === 'vote' && options && options.length > 0) {
    for (let i = 0; i < options.length; i++) {
      await db.prepare(
        'INSERT INTO vote_options (activity_id, content, sort_order) VALUES (?, ?, ?)'
      ).bind(activityId, options[i].trim(), i).run()
    }
  }

  return c.json({ data: { id: activityId } }, 201)
})

/**
 * PATCH /api/activities/:id
 * 更新活动状态（管理员）
 */
activityRoutes.patch('/:id', authMiddleware, async (c) => {
  const db = c.env.DB
  const user = c.get('user')
  const id = c.req.param('id')
  const body = await c.req.json()

  if (user.role !== 'admin') {
    return c.json({ error: '需要管理员权限' }, 403)
  }

  const validStatuses = ['draft', 'active', 'closed', 'published']
  if (body.status && !validStatuses.includes(body.status)) {
    return c.json({ error: '无效状态' }, 400)
  }

  await db.prepare(
    `UPDATE activities SET status = ?, updated_at = datetime('now') WHERE id = ?`
  ).bind(body.status, id).run()

  return c.json({ data: { id, status: body.status } })
})

export { activityRoutes }
