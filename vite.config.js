import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pages } from './pages.js'

const escapeHtml = (text) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

const PAGE_META = /<!--\s*page-meta[\s\S]*?-->/

function metaTags(path) {
  const { title, description, previewDescription } = pages[path]
  const url = `https://maaser.money${path === '/' ? '' : path}`
  return `<title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}">
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(previewDescription)}" />
    <meta property="og:url" content="${url}" />`
}


function pageMeta() {
  let template
  let isBuild = false
  let outDir = 'dist'
  return {
    name: 'page-meta',
    configResolved(config) {
      isBuild = config.command === 'build'
      outDir = resolve(config.root, config.build.outDir)
    },
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        template = html
        return html.replace(PAGE_META, () => metaTags('/'))
      },
    },
    closeBundle() {
      if (!isBuild || !template) return
      for (const path of Object.keys(pages)) {
        if (path === '/') continue
        writeFileSync(resolve(outDir, `${path.slice(1)}.html`), template.replace(PAGE_META, () => metaTags(path)))
      }
    },
  }
}

export default defineConfig({
  plugins: [
    vue(),
    pageMeta()
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  server: {
    open: true,
    host: true
  }
})
