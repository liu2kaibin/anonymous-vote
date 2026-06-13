import { Hono } from 'hono'
import { generateToken } from '../utils/hash.js'

const authRoutes = new Hono()

/**
 * POST /api/auth/login
 * 微信登录 或 管理员口令验证
 */
authRoutes.post('/login', async (c) => {
  const db = c.env.DB
  const body = await c.req.json()

  // 管理员口令登录
  if (body.code) {
    const adminCode = await db.prepare(
      'SELECT * FROM admin_codes WHERE code = ? AND is_active = 1'
    ).bind(body.code).first()

    if (!adminCode) {
      return c.json({ error: '口令无效' }, 401)
    }

    // 管理员使用口令对应的 openid，或创建临时身份
    let user = await db.prepare(
      'SELECT * FROM users WHERE openid = ?'
    ).bind(`admin:${body.code}`).first()

    if (!user) {
      await db.prepare(
        'INSERT INTO users (openid, nickname, role) VALUES (?, ?, ?)'
      ).bind(`admin:${body.code}`, '管理员', 'admin').run()

      user = await db.prepare(
        'SELECT * FROM users WHERE openid = ?'
      ).bind(`admin:${body.code}`).first()
    }

    const token = generateToken({
      id: user.id,
      openid: user.openid,
      role: user.role
    })

    return c.json({
      data: { token, role: user.role, nickname: user.nickname }
    })
  }

  // 微信 openid 登录
  if (body.openid) {
    let user = await db.prepare(
      'SELECT * FROM users WHERE openid = ?'
    ).bind(body.openid).first()

    if (!user) {
      await db.prepare(
        'INSERT INTO users (openid, nickname, role) VALUES (?, ?, ?)'
      ).bind(body.openid, body.nickname || '用户', 'member').run()

      user = await db.prepare(
        'SELECT * FROM users WHERE openid = ?'
      ).bind(body.openid).first()
    }

    const token = generateToken({
      id: user.id,
      openid: user.openid,
      role: user.role
    })

    return c.json({
      data: { token, role: user.role, nickname: user.nickname }
    })
  }

  return c.json({ error: '缺少登录凭证' }, 400)
})

export { authRoutes }
