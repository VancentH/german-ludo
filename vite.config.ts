import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

/** Applied to the static build. Inline style attributes are how seat colors are painted. */
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ')

function productionCsp(): Plugin {
  return {
    name: 'production-csp',
    apply: 'build',
    transformIndexHtml(html) {
      if (html.includes('Content-Security-Policy')) return html
      const meta = `    <meta http-equiv="Content-Security-Policy" content="${CSP}" />\n`
      return html.replace('<head>', `<head>\n${meta}`)
    },
  }
}

const sharedHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
}

export default defineConfig({
  plugins: [react(), tailwindcss(), productionCsp()],
  build: { modulePreload: false },
  server: {
    host: '127.0.0.1',
    port: 4317,
    strictPort: true,
    cors: false,
    fs: { strict: true },
    headers: sharedHeaders,
  },
  preview: {
    host: '127.0.0.1',
    port: 4317,
    strictPort: true,
    cors: false,
    headers: { ...sharedHeaders, 'Content-Security-Policy': `${CSP}; frame-ancestors 'none'` },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
