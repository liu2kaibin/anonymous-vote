<template>
  <view class="container" v-if="activity">
    <!-- 活动信息 -->
    <view class="info-section">
      <text class="info-title">{{ activity.title }}</text>
      <text class="info-desc">{{ activity.description }}</text>
      <view class="info-meta">
        <text class="meta-tag">匿名反馈</text>
        <text class="meta-deadline">截止: {{ formatTime(activity.deadline) }}</text>
      </view>
    </view>

    <!-- 反馈表单 -->
    <view class="form-section" v-if="!hasSubmitted && is_active">
      <textarea
        class="feedback-input"
        v-model="content"
        placeholder="请输入您的反馈内容..."
        maxlength="1000"
        :auto-height="true"
      />
      <view class="char-count">
        <text>{{ content.length }}/1000</text>
      </view>
      <button class="btn-primary" @tap="submitFeedback" :disabled="!content.trim()">
        匿名提交
      </button>
    </view>

    <!-- 已提交 -->
    <view class="submitted-tip" v-if="hasSubmitted && !is_published">
      <text class="tip-icon">✓</text>
      <text class="tip-text">反馈已匿名提交</text>
      <text class="tip-sub">等待管理员公布结果</text>
    </view>

    <!-- 公布的反馈列表 -->
    <view class="feedback-list" v-if="is_published">
      <view class="section-title">
        <text>反馈汇总 ({{ feedbackList.length }}条)</text>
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
      content: '',
      hasSubmitted: false,
      feedbackList: []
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
        this.hasSubmitted = res.data.has_submitted
        if (this.is_published) {
          this.loadFeedback()
        }
      } catch (e) {
        uni.showToast({ title: '加载失败', icon: 'none' })
      }
    },
    async loadFeedback() {
      try {
        const url = API.getFeedbackList.replace(':id', this.activityId)
        const res = await request(url)
        this.feedbackList = res.data || []
      } catch (e) {
        // 静默处理
      }
    },
    async submitFeedback() {
      if (!this.content.trim()) return
      try {
        const url = API.submitFeedback.replace(':id', this.activityId)
        await request(url, 'POST', { content: this.content.trim() })
        uni.showToast({ title: '提交成功', icon: 'success' })
        this.hasSubmitted = true
      } catch (e) {
        uni.showToast({ title: e.message || '提交失败', icon: 'none' })
      }
    },
    formatTime(time) {
      return time ? formatDate(time) : ''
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

.form-section {
  background: #fff;
  border-radius: 16rpx;
  padding: 30rpx;
}

.feedback-input {
  width: 100%;
  min-height: 240rpx;
  padding: 20rpx;
  font-size: 28rpx;
  line-height: 1.6;
  box-sizing: border-box;
  border: 1rpx solid #e8e8e8;
  border-radius: 12rpx;
  background: #fafafa;
}

.char-count {
  text-align: right;
  padding: 8rpx 0 20rpx;
  color: #999;
  font-size: 22rpx;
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

.submitted-tip {
  text-align: center;
  padding: 80rpx 40rpx;
  background: #fff;
  border-radius: 16rpx;
}

.tip-icon {
  display: block;
  font-size: 80rpx;
  color: #52C41A;
  margin-bottom: 20rpx;
}

.tip-text {
  display: block;
  font-size: 32rpx;
  color: #333;
  font-weight: 600;
  margin-bottom: 12rpx;
}

.tip-sub {
  display: block;
  font-size: 26rpx;
  color: #999;
}

.feedback-list {
  margin-top: 20rpx;
}

.section-title {
  font-size: 30rpx;
  font-weight: 600;
  color: #333;
  margin-bottom: 20rpx;
}

.feedback-item {
  background: #fff;
  border-radius: 12rpx;
  padding: 24rpx;
  margin-bottom: 16rpx;
}

.feedback-content {
  font-size: 28rpx;
  color: #333;
  line-height: 1.6;
  display: block;
  margin-bottom: 12rpx;
}

.feedback-time {
  font-size: 22rpx;
  color: #999;
}
</style>
