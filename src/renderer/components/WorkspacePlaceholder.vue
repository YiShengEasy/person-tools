<template>
  <div class="workspace-panel">
    <div class="workspace-header">
      <span>网站登录</span>
    </div>
    <div class="workspace-body placeholder-body">
      <div class="placeholder-content">
        <div class="placeholder-icon">🔧</div>
        <div class="placeholder-title">敬请期待</div>
        <div class="placeholder-desc">网站登录功能开发中...</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.placeholder-body {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
}

.placeholder-content {
  text-align: center;
}

.placeholder-icon {
  font-size: 48px;
  margin-bottom: 16px;
}

.placeholder-title {
  font-size: 20px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 8px;
}

.placeholder-desc {
  font-size: 14px;
  color: var(--text-muted);
}
</style>
