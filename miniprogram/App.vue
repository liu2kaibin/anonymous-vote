<script>
export default {
  onLaunch() {
    // 小程序启动时获取用户登录凭证
    uni.login({
      provider: 'weixin',
      success: (loginRes) => {
        this.globalData.code = loginRes.code
      }
    })
  },
  globalData: {
    code: '',
    userInfo: null,
    baseUrl: 'https://anonymous-vote-api.liu2kaibin.workers.dev'  // 后端API地址，部署后填入
  }
}
</script>

<style>
page {
  background-color: #F5F5F5;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  font-size: 28rpx;
  color: #333;
}
</style>
