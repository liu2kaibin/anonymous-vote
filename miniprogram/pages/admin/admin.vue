<template>
  <view class="container">
    <view class="header">
      <text class="title">管理后台</text>
    </view>

    <!-- 管理员验证 -->
    <view v-if="!isAdmin" class="login-section">
      <text class="login-tip">请输入管理员口令</text>
      <input class="admin-input" v-model="adminCode" placeholder="管理员口令" password />
      <button class="btn-primary" @tap="verifyAdmin">验证</button>
    </view>

    <!-- 管理面板 -->
    <view v-if="isAdmin">
      <!-- 创建新活动 -->
      <view class="create-section">
        <button class="btn-create" @tap="showCreate = true">创建新活动</button>
      </view>

      <!-- 活动列表 -->
      <view class="activity-list">
        <view v-for="item in activities" :key="item.id" class="activity-card">
          <view class="card-header">
            <text class="card-title">{{ item.title }}</text>
            <text class="card-status" :style="{ color: statusColor(item.status) }">
              {{ statusLabel(item.status) }}
            </text>
          </view>
          <text class="card-desc">{{ item.description }}</text>
          <view class="card-actions">
            <text class="action-btn" @tap="viewDetail(item)">查看详情</text>
            <text v-if="item.status === 'active'" class="action-btn action-close" @tap="closeActivity(item)">截止</text>
            <text v-if="item.status === 'closed'" class="action-btn action-publish" @tap="publishResult(item)">公布结果</text>
          </view>
        </view>
      </view>

      <!-- 创建活动弹窗 -->
      <view v-if="showCreate" class="modal-mask" @tap="showCreate = false">
        <view class="modal-content" @tap.stop>
          <text class="modal-title">创建新活动</text>

          <view class="form-group">
            <text class="form-label">活动类型</text>
            <view class="type-picker">
              <text class="type-option" :class="{ active: newActivity.type === 'vote' }" @tap="newActivity.type = 'vote'">投票</text>
              <text class="type-option" :class="{ active: newActivity.type === 'feedback' }" @tap="newActivity.type = 'feedback'">反馈收集</text>
            </view>
          </view>

          <view class="form-group">
            <text class="form-label">标题</text>
            <input class="form-input" v-model="newActivity.title" placeholder="活动标题" />
          </view>

          <view class="form-group">
            <text class="form-label">描述</text>
            <textarea class="form-textarea" v-model="newActivity.description" placeholder="活动描述" />
          </view>

          <view v-if="newActivity.type === 'vote'" class="form-group">
            <text class="form-label">投票选项 (每行一个)</text>
            <textarea class="form-textarea" v-model="newActivity.optionsText" placeholder="选项1&#10;选项2&#10;选项3" />
          </view>

          <view class="form-group">
            <view class="switch-row">
              <text class="form-label">匿名</text>
              <switch :checked="newActivity.is_anonymous" @change="newActivity.is_anonymous = $event.detail.value" color="#4A90D9" />
            </view>
          </view>

          <view v-if="newActivity.type === 'vote'" class="form-group">
            <view class="switch-row">
              <text class="form-label">允许多选</text>
              <switch :checked="newActivity.is_multi_choice" @change="newActivity.is_multi_choice = $event.detail.value" color="#4A90D9" />
            </view>
          </view>

          <view class="form-group">
            <text class="form-label">截止时间</text>
            <picker mode="dateTime" @change="onDeadlineChange">
              <text class="form-input picker-text">{{ newActivity.deadline || '选择截止时间' }}</text>
            </picker>
          </view>

          <view class="modal-actions">
            <button class="btn-cancel" @tap="showCreate = false">取消</button>
            <button class="btn-primary" @tap="createActivity">创建</button>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { request, API } from '@/utils/api'
import { ACTIVITY_STATUS } from '@/utils/util'

export default {
  data() {
    return {
      isAdmin: false,
      adminCode: '',
      activities: [],
      showCreate: false,
      newActivity: {
        type: 'vote',
        title: '',
        description: '',
        optionsText: '',
        is_anonymous: true,
        is_multi_choice: false,
        deadline: ''
      }
    }
  },
  onShow() {
    if (this.isAdmin) {
      this.loadActivities()
    }
  },
  methods: {
    async verifyAdmin() {
      try {
        const res = await request(API.login, 'POST', { code: this.adminCode })
        if (res.data.role === 'admin') {
          this.isAdmin = true
          uni.setStorageSync('userInfo', res.data)
          this.loadActivities()
        }
      } catch (e) {
        uni.showToast({ title: '验证失败', icon: 'none' })
      }
    },
    async loadActivities() {
      try {
        const res = await request(API.getAdminActivities)
        this.activities = res.data || []
      } catch (e) {
        uni.showToast({ title: '加载失败', icon: 'none' })
      }
    },
    async createActivity() {
      const data = { ...this.newActivity }
      if (data.type === 'vote') {
        data.options = data.optionsText.split('\n').filter(s => s.trim())
        delete data.optionsText
      }
      try {
        await request(API.createActivity, 'POST', data)
        uni.showToast({ title: '创建成功', icon: 'success' })
        this.showCreate = false
        this.resetForm()
        this.loadActivities()
      } catch (e) {
        uni.showToast({ title: e.message || '创建失败', icon: 'none' })
      }
    },
    async closeActivity(item) {
      uni.showModal({
        title: '确认截止',
        content: `确定要截止「${item.title}」吗？`,
        success: async (res) => {
          if (res.confirm) {
            try {
              const url = API.updateActivity.replace(':id', item.id)
              await request(url, 'PATCH', { status: 'closed' })
              this.loadActivities()
            } catch (e) {
              uni.showToast({ title: '操作失败', icon: 'none' })
            }
          }
        }
      })
    },
    async publishResult(item) {
      uni.showModal({
        title: '确认公布',
        content: `确定要公布「${item.title}」的结果吗？公布后所有用户可见。`,
        success: async (res) => {
          if (res.confirm) {
            try {
              const url = API.publishResult.replace(':id', item.id)
              await request(url, 'POST')
              uni.showToast({ title: '已公布', icon: 'success' })
              this.loadActivities()
            } catch (e) {
              uni.showToast({ title: '操作失败', icon: 'none' })
            }
          }
        }
      })
    },
    viewDetail(item) {
      uni.navigateTo({ url: `/pages/result/result?id=${item.id}` })
    },
    resetForm() {
      this.newActivity = {
        type: 'vote', title: '', description: '', optionsText: '',
        is_anonymous: true, is_multi_choice: false, deadline: ''
      }
    },
    onDeadlineChange(e) {
      this.newActivity.deadline = e.detail.value
    },
    statusLabel(s) { return ACTIVITY_STATUS[s]?.label || s },
    statusColor(s) { return ACTIVITY_STATUS[s]?.color || '#999' }
  }
}
</script>

<style scoped>
.container { padding: 20rpx 30rpx; min-height: 100vh; }
.header { padding: 30rpx 0 20rpx; }
.title { font-size: 40rpx; font-weight: 700; color: #333; }

.login-section { background: #fff; border-radius: 16rpx; padding: 60rpx 30rpx; margin-top: 60rpx; }
.login-tip { display: block; font-size: 30rpx; color: #666; margin-bottom: 30rpx; text-align: center; }
.admin-input { border: 1rpx solid #e8e8e8; border-radius: 12rpx; padding: 20rpx; font-size: 28rpx; margin-bottom: 30rpx; }
.btn-primary { background: #4A90D9; color: #fff; border: none; border-radius: 12rpx; font-size: 32rpx; height: 88rpx; line-height: 88rpx; }

.create-section { margin-bottom: 20rpx; }
.btn-create { background: #52C41A; color: #fff; border: none; border-radius: 12rpx; font-size: 32rpx; height: 88rpx; line-height: 88rpx; }

.activity-card { background: #fff; border-radius: 16rpx; padding: 30rpx; margin-bottom: 20rpx; }
.card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16rpx; }
.card-title { font-size: 32rpx; font-weight: 600; color: #333; flex: 1; margin-right: 16rpx; }
.card-status { font-size: 24rpx; font-weight: 500; }
.card-desc { font-size: 26rpx; color: #666; margin-bottom: 20rpx; display: block; }
.card-actions { display: flex; gap: 24rpx; }
.action-btn { font-size: 26rpx; color: #4A90D9; padding: 8rpx 0; }
.action-close { color: #FAAD14; }
.action-publish { color: #52C41A; }

.modal-mask { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); display: flex; align-items: flex-end; z-index: 999; }
.modal-content { background: #fff; border-radius: 24rpx 24rpx 0 0; padding: 40rpx; width: 100%; max-height: 80vh; overflow-y: auto; }
.modal-title { font-size: 36rpx; font-weight: 700; display: block; margin-bottom: 30rpx; }

.form-group { margin-bottom: 24rpx; }
.form-label { font-size: 28rpx; color: #333; font-weight: 500; display: block; margin-bottom: 12rpx; }
.form-input { border: 1rpx solid #e8e8e8; border-radius: 12rpx; padding: 20rpx; font-size: 28rpx; }
.form-textarea { border: 1rpx solid #e8e8e8; border-radius: 12rpx; padding: 20rpx; font-size: 28rpx; min-height: 160rpx; width: 100%; box-sizing: border-box; }
.switch-row { display: flex; justify-content: space-between; align-items: center; }
.picker-text { display: block; padding: 20rpx; color: #333; }

.type-picker { display: flex; gap: 16rpx; }
.type-option { padding: 16rpx 40rpx; border: 1rpx solid #e8e8e8; border-radius: 12rpx; font-size: 28rpx; color: #666; }
.type-option.active { background: #4A90D9; color: #fff; border-color: #4A90D9; }

.modal-actions { display: flex; gap: 20rpx; margin-top: 30rpx; }
.btn-cancel { flex: 1; background: #f5f5f5; color: #666; border: none; border-radius: 12rpx; font-size: 32rpx; height: 88rpx; line-height: 88rpx; }
.modal-actions .btn-primary { flex: 1; }
</style>
