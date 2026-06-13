<template>
  <view class="container" v-if="activity">
    <!-- 活动信息 -->
    <view class="info-section">
      <text class="info-title">{{ activity.title }}</text>
      <text class="info-desc">{{ activity.description }}</text>
      <view class="info-meta">
        <text class="meta-tag">{{ activity.is_anonymous ? '匿名投票' : '公开投票' }}</text>
        <text class="meta-tag">{{ activity.is_multi_choice ? '多选' : '单选' }}</text>
        <text class="meta-deadline">截止: {{ formatTime(activity.deadline) }}</text>
      </view>
    </view>

    <!-- 投票选项 -->
    <view class="options-section" v-if="!hasVoted && is_active">
      <view
        v-for="opt in options"
        :key="opt.id"
        class="option-item"
        :class="{ 'option-selected': selectedOptions.includes(opt.id) }"
        @tap="toggleOption(opt.id)"
      >
        <view class="option-radio">
          <view class="radio-inner" v-if="selectedOptions.includes(opt.id)"></view>
        </view>
        <text class="option-text">{{ opt.content }}</text>
      </view>
    </view>

    <!-- 已投票/已公布的结果展示 -->
    <view class="result-section" v-if="hasVoted || is_published">
      <view class="result-item" v-for="opt in options" :key="opt.id">
        <view class="result-header">
          <text class="result-label">{{ opt.content }}</text>
          <text class="result-count">{{ opt.vote_count }} 票</text>
        </view>
        <view class="progress-bar">
          <view class="progress-fill" :style="{ width: getPercent(opt.vote_count) + '%' }"></view>
        </view>
        <text class="result-percent">{{ getPercent(opt.vote_count) }}%</text>
      </view>
    </view>

    <!-- 底部操作 -->
    <view class="action-bar" v-if="is_active && !hasVoted">
      <button class="btn-primary" @tap="submitVote" :disabled="!selectedOptions.length">
        确认投票
      </button>
    </view>

    <view class="voted-tip" v-if="hasVoted && !is_published">
      <text class="tip-text">已提交，等待管理员公布结果</text>
    </view>

    <view class="published-tip" v-if="is_published">
      <text class="tip-text">结果已公布</text>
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
      selectedOptions: [],
      hasVoted: false,
      totalVotes: 0
    }
  },
  computed: {
    is_active() {
      return this.activity?.status === 'active'
    },
    is_published() {
      return this.activity?.status === 'published'
    }
  },
  onLoad(options) {
    if (options.id) {
      this.activityId = options.id
      this.loadActivity()
    }
  },
  methods: {
    async loadActivity() {
      try {
        const url = API.getActivity.replace(':id', this.activityId)
        const res = await request(url)
        this.activity = res.data.activity
        this.options = res.data.options || []
        this.hasVoted = res.data.has_voted
        this.calcTotal()
      } catch (e) {
        uni.showToast({ title: '加载失败', icon: 'none' })
      }
    },
    toggleOption(id) {
      if (!this.activity.is_multi_choice) {
        this.selectedOptions = [id]
      } else {
        const idx = this.selectedOptions.indexOf(id)
        if (idx > -1) {
          this.selectedOptions.splice(idx, 1)
        } else {
          this.selectedOptions.push(id)
        }
      }
    },
    async submitVote() {
      if (!this.selectedOptions.length) return
      try {
        const url = API.submitVote.replace(':id', this.activityId)
        await request(url, 'POST', { option_ids: this.selectedOptions })
        uni.showToast({ title: '投票成功', icon: 'success' })
        this.hasVoted = true
        this.loadActivity()
      } catch (e) {
        uni.showToast({ title: e.message || '投票失败', icon: 'none' })
      }
    },
    calcTotal() {
      this.totalVotes = this.options.reduce((sum, o) => sum + o.vote_count, 0)
    },
    getPercent(count) {
      if (!this.totalVotes) return 0
      return Math.round((count / this.totalVotes) * 100)
    },
    formatTime(time) {
      return time ? formatDate(time) : '无'
    }
  }
}
</script>

<style scoped>
.container {
  padding: 30rpx;
}

.info-section {
  background: #fff;
  border-radius: 16rpx;
  padding: 30rpx;
  margin-bottom: 20rpx;
}

.info-title {
  font-size: 36rpx;
  font-weight: 700;
  color: #333;
  display: block;
  margin-bottom: 16rpx;
}

.info-desc {
  font-size: 28rpx;
  color: #666;
  display: block;
  margin-bottom: 20rpx;
}

.info-meta {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.meta-tag {
  font-size: 22rpx;
  color: #4A90D9;
  background: rgba(74, 144, 217, 0.1);
  padding: 4rpx 16rpx;
  border-radius: 8rpx;
}

.meta-deadline {
  font-size: 22rpx;
  color: #999;
  margin-left: auto;
}

.options-section {
  background: #fff;
  border-radius: 16rpx;
  padding: 20rpx 30rpx;
  margin-bottom: 20rpx;
}

.option-item {
  display: flex;
  align-items: center;
  padding: 24rpx 0;
  border-bottom: 1rpx solid #f0f0f0;
}

.option-item:last-child {
  border-bottom: none;
}

.option-radio {
  width: 40rpx;
  height: 40rpx;
  border: 2rpx solid #ccc;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 20rpx;
}

.option-selected .option-radio {
  border-color: #4A90D9;
}

.radio-inner {
  width: 24rpx;
  height: 24rpx;
  background: #4A90D9;
  border-radius: 50%;
}

.option-text {
  font-size: 30rpx;
  color: #333;
}

.result-section {
  background: #fff;
  border-radius: 16rpx;
  padding: 30rpx;
  margin-bottom: 20rpx;
}

.result-item {
  margin-bottom: 30rpx;
}

.result-item:last-child {
  margin-bottom: 0;
}

.result-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 12rpx;
}

.result-label {
  font-size: 28rpx;
  color: #333;
}

.result-count {
  font-size: 26rpx;
  color: #666;
}

.progress-bar {
  height: 16rpx;
  background: #f0f0f0;
  border-radius: 8rpx;
  overflow: hidden;
  margin-bottom: 8rpx;
}

.progress-fill {
  height: 100%;
  background: #4A90D9;
  border-radius: 8rpx;
  transition: width 0.3s ease;
}

.result-percent {
  font-size: 22rpx;
  color: #999;
}

.action-bar {
  padding: 20rpx 0;
}

.btn-primary {
  background: #4A90D9;
  color: #fff;
  border: none;
  border-radius: 12rpx;
  font-size: 32rpx;
  height: 88rpx;
  line-height: 88rpx;
}

.btn-primary[disabled] {
  background: #b0d0f0;
  color: #fff;
}

.voted-tip, .published-tip {
  text-align: center;
  padding: 40rpx;
}

.tip-text {
  color: #999;
  font-size: 28rpx;
}
</style>
