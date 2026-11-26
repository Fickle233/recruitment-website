import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'

/**
 * 本地开发 + 内网穿透（cpolar 等）
 *
 * 1. 后端默认运行在 3000 端口
 * 2. 前端默认 5173，.env.development 中 VITE_API_BASE_URL 留空即走 proxy，避免跨域
 * 3. 穿透使用 HTTPS 时，在 .env.development 打开 VITE_HMR_CLIENT_PORT=443 修复热更新
 * 4. allowedHosts: true 用于兼容随机穿透域名
 */
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiTarget = env.VITE_PROXY_TARGET || 'http://127.0.0.1:3000'
  const port = Number(env.VITE_DEV_PORT || 5173)
  const hmrClientPort = env.VITE_HMR_CLIENT_PORT ? Number(env.VITE_HMR_CLIENT_PORT) : undefined

  const proxy = {
    '/api': { target: apiTarget, changeOrigin: true, secure: false },
    '/uploads': { target: apiTarget, changeOrigin: true, secure: false },
  }

  return {
    plugins: [vue()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      host: '0.0.0.0',
      port,
      strictPort: false,
      allowedHosts: true,
      hmr: hmrClientPort ? { clientPort: hmrClientPort } : true,
      proxy,
    },
    preview: {
      host: '0.0.0.0',
      port,
      allowedHosts: true,
      proxy,
    },
    build: {
      target: 'es2020',
      sourcemap: false,
      chunkSizeWarningLimit: 800,
      rollupOptions: {
        output: {
          /**
           * 手动分包：
           * - vue 运行时 + 路由抽成独立 chunk，业务代码更新时用户不必重新下载框架
           * - 便于浏览器长缓存，减少首屏总体积
           * 注意：Vite 8（rolldown）只支持函数形式的 manualChunks
           */
          manualChunks(id) {
            if (!id.includes('node_modules')) return
            if (id.includes('vue-router') || id.includes('/vue/') || id.includes('@vue/')) {
              return 'vue-vendor'
            }
            if (id.includes('axios')) return 'axios'
          },
        },
      },
    },
  }
})
