/**
 * 鉴权中间件 - 验证 JWT token
 */
export async function authMiddleware(c, next) {
  const authHeader = c.req.header('Authorization')
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return c.json({ error: '未授权' }, 401)
  }

  const token = authHeader.substring(7)
  try {
    // 简单 token 验证（生产环境应使用 JWT 库）
    const payload = JSON.parse(atob(token))
    c.set('user', payload)
    await next()
  } catch {
    return c.json({ error: 'token 无效' }, 401)
  }
}

/**
 * 管理员中间件 - 验证管理员角色
 */
export async function adminMiddleware(c, next) {
  const user = c.get('user')
  if (!user || user.role !== 'admin') {
    return c.json({ error: '需要管理员权限' }, 403)
  }
  await next()
}
