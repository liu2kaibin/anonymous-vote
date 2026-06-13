/**
 * 格式化日期
 */
export function formatDate(date, fmt = 'yyyy-MM-dd HH:mm') {
  if (!(date instanceof Date)) {
    date = new Date(date)
  }
  const o = {
    'M+': date.getMonth() + 1,
    'd+': date.getDate(),
    'H+': date.getHours(),
    'm+': date.getMinutes(),
    's+': date.getSeconds()
  }
  if (/(y+)/.test(fmt)) {
    fmt = fmt.replace(RegExp.$1, (date.getFullYear() + '').substr(4 - RegExp.$1.length))
  }
  for (const k in o) {
    if (new RegExp('(' + k + ')').test(fmt)) {
      fmt = fmt.replace(
        RegExp.$1,
        RegExp.$1.length === 1 ? o[k] : ('00' + o[k]).substr(('' + o[k]).length)
      )
    }
  }
  return fmt
}

/**
 * 生成唯一ID
 */
export function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9)
}

/**
 * 活动状态映射
 */
export const ACTIVITY_STATUS = {
  draft: { label: '草稿', color: '#999' },
  active: { label: '进行中', color: '#4A90D9' },
  closed: { label: '已截止', color: '#FAAD14' },
  published: { label: '已公布', color: '#52C41A' }
}

/**
 * 活动类型映射
 */
export const ACTIVITY_TYPE = {
  vote: '投票',
  feedback: '反馈收集'
}
