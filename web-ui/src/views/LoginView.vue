<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { User, Lock } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const authStore = useAuthStore()
const loading = ref(false)

const form = reactive({
  username: 'admin',
  password: 'admin',
})

async function handleLogin() {
  if (!form.username || !form.password) {
    ElMessage.warning('请输入用户名和密码')
    return
  }

  loading.value = true
  await new Promise((resolve) => setTimeout(resolve, 300))

  const success = authStore.login(form.username, form.password)
  loading.value = false

  if (!success) {
    ElMessage.error('用户名或密码错误')
    return
  }

  ElMessage.success(`欢迎，${authStore.user?.displayName}`)
  router.push('/')
}
</script>

<template>
  <div class="login-page">
    <div class="login-panel page-card">
      <div class="login-panel__header">
        <div class="login-logo">TY</div>
        <div>
          <h1>锂膜搬运双臂机器人</h1>
          <p>操作系统登录</p>
        </div>
      </div>

      <el-form label-position="top" @submit.prevent="handleLogin">
        <el-form-item label="用户名">
          <el-input v-model="form.username" placeholder="admin / operator / user" :prefix-icon="User" />
        </el-form-item>
        <el-form-item label="密码">
          <el-input
            v-model="form.password"
            type="password"
            show-password
            placeholder="admin 或 user"
            :prefix-icon="Lock"
            @keyup.enter="handleLogin"
          />
        </el-form-item>
        <el-button type="primary" class="login-btn" :loading="loading" @click="handleLogin">
          登录系统
        </el-button>
      </el-form>

      <div class="login-hint">
        <p>测试账号：</p>
        <ul>
          <li>管理员 / 操作员：admin 或 operator，密码 admin</li>
          <li>用户：user，密码 user</li>
        </ul>
      </div>
    </div>
  </div>
</template>

<style scoped>
.login-page {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 24px;
  background: linear-gradient(135deg, #f5f7fa 0%, #e4e7ed 100%);
}

.login-panel {
  width: 100%;
  max-width: 420px;
  padding: 36px 32px;
}

.login-panel__header {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 28px;
}

.login-logo {
  width: 52px;
  height: 52px;
  border-radius: 12px;
  display: grid;
  place-items: center;
  font-weight: 700;
  font-size: 18px;
  color: #fff;
  background: var(--primary-color);
}

.login-panel__header h1 {
  margin: 0 0 4px;
  font-size: 20px;
  color: var(--text-primary);
}

.login-panel__header p {
  margin: 0;
  color: var(--text-secondary);
  font-size: 14px;
}

.login-btn {
  width: 100%;
  margin-top: 8px;
}

.login-hint {
  margin-top: 24px;
  padding-top: 16px;
  border-top: 1px solid #ebeef5;
  font-size: 12px;
  color: var(--text-secondary);
}

.login-hint p {
  margin: 0 0 8px;
}

.login-hint ul {
  margin: 0;
  padding-left: 18px;
  line-height: 1.8;
}
</style>
