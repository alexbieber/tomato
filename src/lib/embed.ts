export function isPrivateUrl(url: string) {
  try {
    const u = new URL(url)
    const host = u.hostname
    if (host === 'localhost' || host === '127.0.0.1' || host === '::1' || host.endsWith('.local')) return true
    if (/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(host)) return true
    return false
  } catch {
    return false
  }
}

export function isSameOrigin(url: string) {
  try {
    return new URL(url).origin === window.location.origin
  } catch {
    return false
  }
}

export function proxySrc(url: string) {
  return `/api/html?url=${encodeURIComponent(url)}`
}

export function hostKey(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '').toLowerCase()
  } catch {
    return url
  }
}

export function htmlToText(html: string) {
  if (typeof DOMParser === 'undefined' || !html) return ''
  try {
    const doc = new DOMParser().parseFromString(html, 'text/html')
    doc.querySelectorAll('script, style, noscript, svg').forEach((el) => el.remove())
    return (doc.body?.innerText || '')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
      .slice(0, 14000)
  } catch {
    return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 14000)
  }
}

export function preparePageHtml(html: string, url: string) {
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

export function isReaderJunk(text: string) {
  return /AbuseAlleviationError|Suspicious action: Request to localhost|Could not extract full page text/i.test(text)
}

export function isPlaceholderText(text: string) {
  return (
    isReaderJunk(text) ||
    /I read it from the live tab, not a public reader|Could not extract full page text/i.test(text)
  )
}
