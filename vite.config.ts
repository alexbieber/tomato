import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import electron from 'vite-plugin-electron/simple'

function preparePageHtml(html: string, url: string) {
  let origin = url
  try {
    origin = new URL(url).origin + '/'
  } catch {
    /* keep */
  }
  let out = html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<meta[^>]+http-equiv=["']?content-security-policy[^>]*>/gi, '')
    .replace(/\son[a-z]+="[^"]*"/gi, '')
    .replace(/\son[a-z]+='[^']*'/gi, '')
  if (/<base\s/i.test(out)) {
    out = out.replace(/<base\s[^>]*>/i, `<base href="${origin}">`)
  } else if (/<head/i.test(out)) {
    out = out.replace(/<head([^>]*)>/i, `<head$1><base href="${origin}">`)
  } else {
    out = `<head><base href="${origin}"></head>${out}`
  }
  return out
}

function readProxy(): Plugin {
  return {
    name: 'tomato-read-proxy',
    configureServer(server) {
      server.middlewares.use('/api/read', (req, res) => {
        void (async () => {
          try {
            const url = new URL(req.url || '', 'http://localhost').searchParams.get('url')
            if (!url) {
              res.statusCode = 400
              res.end('missing url')
              return
            }
            const upstream = await fetch(`https://r.jina.ai/${url}`, {
              headers: { Accept: 'text/plain', 'User-Agent': 'TomatoBrowser/0.1' },
            })
            const text = await upstream.text()
            res.setHeader('Content-Type', 'text/plain; charset=utf-8')
            res.setHeader('Cache-Control', 'no-store')
            res.end(text)
          } catch (error) {
            res.statusCode = 502
            res.end(error instanceof Error ? error.message : 'read failed')
          }
        })()
      })

      server.middlewares.use('/api/html', (req, res) => {
        void (async () => {
          try {
            const url = new URL(req.url || '', 'http://localhost').searchParams.get('url')
            if (!url || !/^https?:\/\//i.test(url)) {
              res.statusCode = 400
              res.end('missing url')
              return
            }
            const upstream = await fetch(url, {
              headers: { 'User-Agent': 'Mozilla/5.0 TomatoBrowser/0.1', Accept: 'text/html' },
              redirect: 'follow',
            })
            const html = preparePageHtml(await upstream.text(), url)
            res.setHeader('Content-Type', 'text/html; charset=utf-8')
            res.setHeader('Cache-Control', 'no-store')
            res.setHeader('X-Frame-Options', 'SAMEORIGIN')
            res.end(html.slice(0, 400_000))
          } catch (error) {
            res.statusCode = 502
            res.end(error instanceof Error ? error.message : 'html failed')
          }
        })()
      })

      server.middlewares.use('/api/mcp', (req, res) => {
        void (async () => {
          try {
            if (req.method !== 'POST') {
              res.statusCode = 405
              res.end('POST only')
              return
            }
            const url = new URL(req.url || '', 'http://localhost').searchParams.get('url')
            if (!url || !/^https?:\/\//i.test(url)) {
              res.statusCode = 400
              res.end('missing url')
              return
            }
            const chunks: Buffer[] = []
            for await (const chunk of req) chunks.push(chunk as Buffer)
            const body = Buffer.concat(chunks).toString('utf8')
            const upstream = await fetch(url, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
              body,
            })
            const text = await upstream.text()
            res.setHeader('Content-Type', 'application/json; charset=utf-8')
            res.end(text)
          } catch (error) {
            res.statusCode = 502
            res.end(JSON.stringify({ jsonrpc: '2.0', error: { message: error instanceof Error ? error.message : 'mcp failed' } }))
          }
        })()
      })

      server.middlewares.use('/api/search', (req, res) => {
        void (async () => {
          try {
            const q = new URL(req.url || '', 'http://localhost').searchParams.get('q') || ''
            const upstream = await fetch(
              `https://html.duckduckgo.com/html/?q=${encodeURIComponent(q)}`,
              { headers: { 'User-Agent': 'TomatoBrowser/0.1' } },
            )
            const html = await upstream.text()
            res.setHeader('Content-Type', 'text/html; charset=utf-8')
            res.end(html)
          } catch (error) {
            res.statusCode = 502
            res.end(error instanceof Error ? error.message : 'search failed')
          }
        })()
      })
    },
  }
}

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    tailwindcss(),
    readProxy(),
    ...(mode === 'electron'
      ? [
          electron({
            main: { entry: 'electron/main.ts' },
            preload: { input: 'electron/preload.ts' },
          }),
        ]
      : []),
  ],
}))
