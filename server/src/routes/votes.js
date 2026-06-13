import { Hono } from 'hono'
import { authMiddleware } from '../middleware/auth.js'
import { hashOpenId } from '../utils/hash.js'

const voteRoutes = new Hono()

/**
 * POST /api/activities/:id/vote
 * 提交投票
 */
voteRoutes.post('/:id/vote', authMiddleware, async (c) => {
  const db = c.env.DB
  const user = c.get('user')
  const activityId = c.req.param('id')
  const body = await c.req.json()
  const { option_ids } = body

  if (!option_ids || !option_ids.length) {
    return c.json({ error: '请选择投票选项' }, 400)
  }

  // 验证活动状态
  const activity = await db.prepare(
    'SELECT * FROM activities WHERE id = ? AND type = ? AND status = ?'
  ).bind(activityId, 'vote', 'active').first()

  if (!activity) {
    return c.json({ error: '活动不存在或已截止' }, 400)
  }

  // 验证单选/多选
  if (!activity.is_multi_choice && option_ids.length > 1) {
    return c.json({ error: '该活动为单选' }, 400)
  }

  const userHash = await hashOpenId(user.openid)

  // 检查是否已投票
  const existing = await db.prepare(
    'SELECT id FROM vote_records WHERE activity_id = ? AND user_hash = ? LIMIT 1'
  ).bind(activityId, userHash).first()

  if (existing) {
    return c.json({ error: '已投过票' }, 400)
  }

  // 验证选项属于该活动
  const validOptions = await db.prepare(
    `SELECT id FROM vote_options WHERE activity_id = ? AND id IN (${option_ids.map(() => '?').join(',')})`
  ).bind(activityId, ...option_ids).all()

  if (validOptions.results.length !== option_ids.length) {
    return c.json({ error: '存在无效选项' }, 400)
  }

  // 插入投票记录
  for (const optionId of option_ids) {
    await db.prepare(
      'INSERT INTO vote_records (activity_id, option_id, user_hash) VALUES (?, ?, ?)'
    ).bind(activityId, optionId, userHash).run()
  }

  return c.json({ data: { success: true } })
})

/**
 * GET /api/activities/:id/result
 * 获取投票/反馈结果（仅公布状态或管理员可见）
 */
voteRoutes.get('/:id/result', async (c) => {
  const db = c.env.DB
  const activityId = c.req.param('id')

  const activity = await db.prepare(
    'SELECT * FROM activities WHERE id = ?'
  ).bind(activityId).first()

  if (!activity) {
    return c.json({ error: '活动不存在' }, 404)
  }

  // 非管理员只能看已公布的结果
  const user = c.get('user')
  if (activity.status !== 'published' && (!user || user.role !== 'admin')) {
    return c.json({ error: '结果尚未公布' }, 403)
  }

  const result = { activity: { ...activity }, options: [], feedback: [] }

  if (activity.type === 'vote') {
    const options = await db.prepare(
      `SELECT vo.id, vo.content, COALESCE(vc.vote_count, 0) as vote_count
       FROM vote_options vo
       LEFT JOIN (
         SELECT option_id, COUNT(*) as vote_count
         FROM vote_records WHERE activity_id = ?
         GROUP BY option_id
       ) vc ON vo.id = vc.option_id
       WHERE vo.activity_id = ?
       ORDER BY vo.sort_order`
    ).bind(activityId, activityId).all()
    result.options = options.results
  }

  if (activity.type === 'feedback') {
    const feedbackData = await db.prepare(
      'SELECT content, created_at FROM feedback WHERE activity_id = ? ORDER BY created_at'
    ).bind(activityId).all()
    result.feedback = feedbackData.results
  }

  return c.json({ data: result })
})

/**
 * POST /api/activities/:id/publish
 * 公布结果（管理员）
 */
voteRoutes.post('/:id/publish', authMiddleware, async (c) => {
  const db = c.env.DB
  const user = c.get('user')

  if (user.role !== 'admin') {
    return c.json({ error: '需要管理员权限' }, 403)
  }

  const activityId = c.req.param('id')

  await db.prepare(
    `UPDATE activities SET status = 'published', updated_at = datetime('now') WHERE id = ?`
  ).bind(activityId).run()

  return c.json({ data: { success: true } })
})

export { voteRoutes }
