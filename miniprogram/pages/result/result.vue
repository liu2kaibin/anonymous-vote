<template>
  <view class="container" v-if="activity">
    <view class="info-section">
      <text class="info-title">{{ activity.title }}</text>
      <text class="info-desc">{{ activity.description }}</text>
    </view>

    <!-- 投票结果 -->
    <view v-if="activity.type === 'vote'" class="vote-result">
      <view class="stat-card">
        <text class="stat-num">{{ totalVotes }}</text>
        <text class="stat-label">总投票数</text>
      </view>
      <view class="result-item" v-for="opt in options" :key="opt.id">
        <view class="result-header">
          <text class="result-label">{{ opt.content }}</text>
          <text class="result-count">{{ opt.vote_count }}票 ({{ getPercent(opt.vote_count) }}%)</text>
        </view>
        <view class="progress-bar">
          <view class="progress-fill" :style="{ width: getPercent(opt.vote_count) + '%' }"></view>
        </view>
      </view>
    </view>

    <!-- 反馈结果 -->
    <view v-if="activity.type === 'feedback'" class="feedback-result">
      <view class="stat-card">
        <text class="stat-num">{{ feedbackList.length }}</text>
        <text class="stat-label">反馈总数</text>
      </view>
      <view class="feedback-item" v-for="(item, idx) in feedbackList" :key="idx">
        <text class="feedback-content">{{ item.content }}</text>
        <text class="feedback-time">{{ formatTime(item.created_at) }}</text>
      </view>
    </view>
  </view>
</template>

<script>
import { request, API } from '@/utils/api'
import { formatDate } from '@/utils/util'

export default {
  data() {
    return {
      activity: null,
      options: [],
      feedbackList: [],
      totalVotes: 0
    }
  },
  onLoad(options) {
    if (options.id) {
      this.activityId = options.id
      this.loadResult()
    }
  },
  methods: {
    async loadResult() {
      try {
        const url = API.getVoteResult.replace(':id', this.activityId)
        const res = await request(url)
        this.activity = res.data.activity
        this.options = res.data.options || []
        this.feedbackList = res.data.feedback || []
        this.totalVotes = this.options.reduce((s, o) => s + o.vote_count, 0)
      } catch (e) {
        uni.showToast({ title: '加载失败', icon: 'none' })
      }
    },
    getPercent(count) {
      if (!this.totalVotes) return 0
      return Math.round((count / this.totalVotes) * 100)
    },
    formatTime(time) {
      return time ? formatDate(time) : ''
    }
  }
}
</script>

<style scoped>
.container { padding: 30rpx; }
.info-section { background: #fff; border-radius: 16rpx; padding: 30rpx; margin-bottom: 20rpx; }
.info-title { font-size: 36rpx; font-weight: 700; color: #333; display: block; margin-bottom: 16rpx; }
.info-desc { font-size: 28rpx; color: #666; display: block; }
.stat-card { background: #fff; border-radius: 16rpx; padding: 30rpx; text-align: center; margin-bottom: 20rpx; }
.stat-num { display: block; font-size: 56rpx; font-weight: 700; color: #4A90D9; }
.stat-label { display: block; font-size: 26rpx; color: #999; margin-top: 8rpx; }
.result-item { background: #fff; border-radius: 12rpx; padding: 24rpx; margin-bottom: 16rpx; }
.result-header { display: flex; justify-content: space-between; margin-bottom: 12rpx; }
.result-label { font-size: 28rpx; color: #333; }
.result-count { font-size: 26rpx; color: #666; }
.progress-bar { height: 16rpx; background: #f0f0f0; border-radius: 8rpx; overflow: hidden; }
.progress-fill { height: 100%; background: #4A90D9; border-radius: 8rpx; }
.feedback-item { background: #fff; border-radius: 12rpx; padding: 24rpx; margin-bottom: 16rpx; }
.feedback-content { font-size: 28rpx; color: #333; line-height: 1.6; display: block; margin-bottom: 12rpx; }
.feedback-time { font-size: 22rpx; color: #999; }
</style>
