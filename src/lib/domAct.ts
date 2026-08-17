import type { PageTarget } from './types'

type WebviewEl = HTMLElement & {
  executeJavaScript?: (code: string) => Promise<unknown>
}

function webviewOf(frame: HTMLElement | null): WebviewEl | null {
  return (frame?.querySelector('webview') as WebviewEl | null) || null
}

function iframeDoc(frame: HTMLElement | null): Document | null {
  const iframe = frame instanceof HTMLIFrameElement ? frame : frame?.querySelector('iframe')
  try {
    return iframe?.contentDocument || iframe?.contentWindow?.document || null
  } catch {
    return null
  }
}

const INSPECT = `(() => {
  const vw = window.innerWidth || 1;
  const vh = window.innerHeight || 1;
  const nodes = [...document.querySelectorAll('a[href], button, [role="button"], input, textarea, select, [contenteditable="true"]')];
  return nodes.slice(0, 40).map((el, i) => {
    const r = el.getBoundingClientRect();
    const name = (el.getAttribute('aria-label') || el.getAttribute('placeholder') || el.innerText || el.getAttribute('name') || el.getAttribute('value') || el.tagName)
      .replace(/\\s+/g, ' ').trim().slice(0, 80);
    return {
      id: 'd' + (i + 1),
      kind: el.tagName === 'A' ? 'link' : /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable ? 'input' : 'button',
      name: name || el.tagName.toLowerCase(),
      href: el.tagName === 'A' ? el.href : undefined,
      x: Math.round(((r.left + r.width / 2) / vw) * 100),
      y: Math.round(((r.top + r.height / 2) / vh) * 100),
    };
  }).filter((t) => t.name && t.y >= -5 && t.y <= 105);
})()`

function clickScript(needle: string) {
  return `(() => {
    const q = ${JSON.stringify(needle.toLowerCase())};
    const nodes = [...document.querySelectorAll('a[href], button, [role="button"], input[type="submit"], [type="button"]')];
    const el = nodes.find((n) => {
      const t = (n.innerText || n.getAttribute('aria-label') || n.getAttribute('value') || n.getAttribute('name') || '').replace(/\\s+/g, ' ').trim().toLowerCase();
      return t === q || t.includes(q) || q.includes(t);
    });
    if (!el) return { ok: false };
    const r = el.getBoundingClientRect();
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
    if (typeof el.click === 'function') el.click();
    return { ok: true, href: el.href || location.href, x: r.left, y: r.top, url: location.href };
  })()`
}

function typeScript(needle: string, value: string) {
  return `(() => {
    const q = ${JSON.stringify(needle.toLowerCase())};
    const val = ${JSON.stringify(value)};
    const nodes = [...document.querySelectorAll('input, textarea, [contenteditable="true"]')];
    const el = nodes.find((n) => {
      const t = (n.getAttribute('aria-label') || n.getAttribute('placeholder') || n.getAttribute('name') || n.id || n.getAttribute('data-placeholder') || '').toLowerCase();
      return t === q || t.includes(q) || q.includes(t);
    }) || nodes.find((n) => (n.type !== 'hidden' && !n.disabled) || n.isContentEditable);
    if (!el) return { ok: false };
    el.focus();
    if (el.isContentEditable) {
      el.textContent = val;
      el.dispatchEvent(new InputEvent('input', { bubbles: true, data: val, inputType: 'insertText' }));
    } else {
      el.value = val;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
    return { ok: true, url: location.href };
  })()`
}

export async function inspectFrame(frame: HTMLElement | null): Promise<PageTarget[]> {
  const web = webviewOf(frame)
  if (web?.executeJavaScript) {
    try {
      const raw = await web.executeJavaScript(INSPECT)
      const rows = (typeof raw === 'string' ? JSON.parse(raw) : raw) as PageTarget[]
      return (rows || []).map((t) => ({ ...t, risky: false }))
    } catch {
      return []
    }
  }
  const doc = iframeDoc(frame)
  if (!doc) return []
  const vw = doc.defaultView?.innerWidth || 1
  const vh = doc.defaultView?.innerHeight || 1
  const nodes = [...doc.querySelectorAll('a[href], button, [role="button"], input, textarea, select, [contenteditable="true"]')] as HTMLElement[]
  return nodes.slice(0, 40).map((el, i) => {
    const r = el.getBoundingClientRect()
    const name = (
      el.getAttribute('aria-label') ||
      el.getAttribute('placeholder') ||
      el.innerText ||
      el.getAttribute('name') ||
      ''
    )
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 80)
    return {
      id: `d${i + 1}`,
      kind: (el.tagName === 'A'
        ? 'link'
        : /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable
          ? 'input'
          : 'button') as PageTarget['kind'],
      name: name || el.tagName.toLowerCase(),
      href: el.tagName === 'A' ? (el as HTMLAnchorElement).href : undefined,
      x: Math.round(((r.left + r.width / 2) / vw) * 100),
      y: Math.round(((r.top + r.height / 2) / vh) * 100),
      risky: false,
    }
  })
}

export async function clickFrame(frame: HTMLElement | null, needle: string) {
  const web = webviewOf(frame)
  if (web?.executeJavaScript) {
    try {
      const raw = await web.executeJavaScript(clickScript(needle))
      return (typeof raw === 'string' ? JSON.parse(raw) : raw) as { ok: boolean; href?: string; url?: string }
    } catch {
      return { ok: false }
    }
  }
  const doc = iframeDoc(frame)
  if (!doc) return { ok: false }
  const q = needle.toLowerCase()
  const nodes = [...doc.querySelectorAll('a[href], button, [role="button"]')] as HTMLElement[]
  const el = nodes.find((n) => {
    const t = (n.innerText || n.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().toLowerCase()
    return t === q || t.includes(q)
  })
  if (!el) return { ok: false }
  el.click()
  const href = el.tagName === 'A' ? (el as HTMLAnchorElement).href : undefined
  return { ok: true, href, url: doc.location?.href }
}

export async function typeFrame(frame: HTMLElement | null, needle: string, value: string) {
  const web = webviewOf(frame)
  if (web?.executeJavaScript) {
    try {
      const raw = await web.executeJavaScript(typeScript(needle, value))
      return (typeof raw === 'string' ? JSON.parse(raw) : raw) as { ok: boolean }
    } catch {
      return { ok: false }
    }
  }
  const doc = iframeDoc(frame)
  if (!doc) return { ok: false }
  const q = needle.toLowerCase()
  const nodes = [...doc.querySelectorAll('input, textarea')] as HTMLInputElement[]
  const el =
    nodes.find((n) =>
      `${n.getAttribute('aria-label') || ''} ${n.placeholder} ${n.name}`.toLowerCase().includes(q),
    ) || nodes.find((n) => n.type !== 'hidden' && !n.disabled)
  if (!el) return { ok: false }
  el.focus()
  el.value = value
  el.dispatchEvent(new Event('input', { bubbles: true }))
  return { ok: true }
}

export async function scrollFrame(frame: HTMLElement | null, amount: number) {
  const web = webviewOf(frame)
  web?.executeJavaScript?.(`window.scrollBy({ top: ${amount}, behavior: 'smooth' })`)
  const iframe = frame instanceof HTMLIFrameElement ? frame : frame?.querySelector('iframe')
  try {
    iframe?.contentWindow?.scrollBy({ top: amount, behavior: 'smooth' })
  } catch {
    /* cross-origin */
  }
}

export async function frameInnerText(frame: HTMLElement | null) {
  const web = webviewOf(frame)
  if (web?.executeJavaScript) {
    try {
      return String(await web.executeJavaScript('(document.body && document.body.innerText) || document.title || ""'))
    } catch {
      return ''
    }
  }
  const doc = iframeDoc(frame)
  return (doc?.body?.innerText || '').trim()
}

export async function frameUrl(frame: HTMLElement | null) {
  const web = webviewOf(frame)
  if (web?.executeJavaScript) {
    try {
      return String(await web.executeJavaScript('location.href'))
    } catch {
      return ''
    }
  }
  return iframeDoc(frame)?.location?.href || ''
}
