const API = {
  // 基础地址，部署后替换
  baseUrl: 'https://anonymous-vote-api.liu2kaibin.workers.dev',

  // 用户相关
  login: '/api/auth/login',
  getUserInfo: '/api/auth/user',

  // 投票活动
  getActivities: '/api/activities',
  getActivity: '/api/activities/:id',
  createActivity: '/api/activities',
  updateActivity: '/api/activities/:id',
  deleteActivity: '/api/activities/:id',
  publishResult: '/api/activities/:id/publish',

  // 投票
  submitVote: '/api/activities/:id/vote',
  getVoteResult: '/api/activities/:id/result',

  // 反馈
  submitFeedback: '/api/activities/:id/feedback',
  getFeedbackList: '/api/activities/:id/feedback',

  // 管理员
  getAdminActivities: '/api/admin/activities',
  getAdminDetail: '/api/admin/activities/:id',
}

// 封装请求方法
function request(url, method = 'GET', data = {}) {
  return new Promise((resolve, reject) => {
    const userInfo = uni.getStorageSync('userInfo')
    const header = {}
    if (userInfo && userInfo.token) {
      header['Authorization'] = `Bearer ${userInfo.token}`
    }

    uni.request({
      url: API.baseUrl + url,
      method,
      data,
      header,
      success: (res) => {
        if (res.statusCode === 200) {
          resolve(res.data)
        } else if (res.statusCode === 401) {
          // 未授权，跳转登录
          uni.removeStorageSync('userInfo')
          reject(new Error('未授权，请重新登录'))
        } else {
          reject(new Error(res.data.message || '请求失败'))
        }
      },
      fail: (err) => {
        reject(new Error(err.errMsg || '网络错误'))
      }
    })
  })
}

export { API, request }
