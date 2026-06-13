<template>
  <view class="container">
    <!-- 顶部状态栏 -->
    <view class="header">
      <text class="title">匿名投票与反馈</text>
    </view>

    <!-- 活动列表 -->
    <view class="activity-list">
      <view
        v-for="item in activities"
        :key="item.id"
        class="activity-card"
        @tap="goToActivity(item)"
      >
        <view class="card-header">
          <text class="card-title">{{ item.title }}</text>
          <text class="card-status" :style="{ color: statusColor(item.status) }">
            {{ statusLabel(item.status) }}
          </text>
        </view>
        <text class="card-desc">{{ item.description }}</text>
        <view class="card-footer">
          <text class="card-type">{{ typeLabel(item.type) }}</text>
          <text class="card-time">截止: {{ formatTime(item.deadline) }}</text>
        </view>
      </view>

      <!-- 空状态 -->
      <view v-if="!activities.length" class="empty-state">
        <text class="empty-text">暂无进行中的活动</text>
      </view>
    </view>
  </view>
</template>

<script>
import { request, API } from '@/utils/api'
import { formatDate, ACTIVITY_STATUS, ACTIVITY_TYPE } from '@/utils/util'

export default {
  data() {
    return {
      activities: []
    }
  },
  onShow() {
    this.loadActivities()
  },
  onPullDownRefresh() {
    this.loadActivities().then(() => uni.stopPullDownRefresh())
  },
  methods: {
    async loadActivities() {
      try {
        const res = await request(API.getActivities)
        this.activities = res.data || []
      } catch (e) {
        uni.showToast({ title: '加载失败', icon: 'none' })
      }
    },
    goToActivity(item) {
      if (item.type === 'vote') {
        uni.navigateTo({ url: `/pages/vote/vote?id=${item.id}` })
      } else {
        uni.navigateTo({ url: `/pages/feedback/feedback?id=${item.id}` })
      }
    },
    statusLabel(status) {
      return ACTIVITY_STATUS[status]?.label || status
    },
    statusColor(status) {
      return ACTIVITY_STATUS[status]?.color || '#999'
    },
    typeLabel(type) {
      return ACTIVITY_TYPE[type] || type
    },
    formatTime(time) {
      return time ? formatDate(time) : '无截止时间'
    }
  }
}
</script>

<style scoped>
.container {
  padding: 20rpx 30rpx;
}

.header {
  padding: 30rpx 0 20rpx;
}

.title {
  font-size: 40rpx;
  font-weight: 700;
  color: #333;
}

.activity-list {
  margin-top: 20rpx;
}

.activity-card {
  background: #fff;
  border-radius: 16rpx;
  padding: 30rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.05);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16rpx;
}

.card-title {
  font-size: 32rpx;
  font-weight: 600;
  color: #333;
  flex: 1;
  margin-right: 16rpx;
}

.card-status {
  font-size: 24rpx;
  font-weight: 500;
}

.card-desc {
  font-size: 26rpx;
  color: #666;
  margin-bottom: 20rpx;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-type {
  font-size: 22rpx;
  color: #4A90D9;
  background: rgba(74, 144, 217, 0.1);
  padding: 4rpx 16rpx;
  border-radius: 8rpx;
}

.card-time {
  font-size: 22rpx;
  color: #999;
}

.empty-state {
  text-align: center;
  padding: 120rpx 0;
}

.empty-text {
  color: #999;
  font-size: 28rpx;
}
</style>
