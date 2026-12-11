import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readdirSync } from 'node:fs'
import { resolve } from 'node:path'

// uma entrada por view: todo resources/*.html vira uma página compilada
const root = resolve(__dirname, 'resources')
const input = Object.fromEntries(
    readdirSync(root)
        .filter((file) => file.endsWith('.html'))
        .map((file) => [file.replace('.html', ''), resolve(root, file)])
)

export default defineConfig({
    root,
    plugins: [react()],
    build: {
        outDir: resolve(__dirname, 'public'),
        emptyOutDir: true,
        rollupOptions: { input }
    },
    server: {
        host: true,
        port: 5173,
        proxy: {
            '/api': {
                target: 'http://nodeweb_host:3000',
                rewrite: (path) => path.replace(/^\/api/, '')
            }
        }
    }
})
