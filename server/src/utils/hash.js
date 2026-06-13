/**
 * 使用 Web Crypto API 对 openid 进行 SHA-256 哈希
 * 用于匿名场景：防止重复投票/提交，但不暴露用户身份
 */
export async function hashOpenId(openid, salt = 'anonymous-vote-2026') {
  const encoder = new TextEncoder()
  const data = encoder.encode(openid + salt)
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
}

/**
 * 生成简单的 base64 token（生产环境替换为 JWT）
 */
export function generateToken(payload) {
  const data = JSON.stringify({
    ...payload,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000  // 7天过期
  })
  return btoa(data)
}

/**
 * 验证 token
 */
export function verifyToken(token) {
  try {
    const data = JSON.parse(atob(token))
    if (data.exp && data.exp < Date.now()) {
      return null
    }
    return data
  } catch {
    return null
  }
}
