import { useEffect, useRef } from 'react'
import { isSameOrigin, proxySrc } from '../lib/embed'

export function LivePage({
  url,
  title,
  desktop,
  onNavigate,
  onSparse,
}: {
  url: string
  title: string
  desktop: boolean
  onNavigate: (url: string) => void
  onSparse: () => void
}) {
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const onNavigateRef = useRef(onNavigate)
  const onSparseRef = useRef(onSparse)
  onNavigateRef.current = onNavigate
  onSparseRef.current = onSparse
  const same = isSameOrigin(url)
  const src = desktop || same ? url : proxySrc(url)

  useEffect(() => {
    const iframe = iframeRef.current
    if (!iframe || desktop) return
    let cancelled = false
    let sparseSent = false

    function bind() {
      const frame = iframeRef.current
      const doc = frame?.contentDocument
      if (!doc || cancelled) return
      const text = (doc.body?.innerText || '').replace(/\s+/g, ' ').trim()
      if (!same && !sparseSent && text.length < 80) {
        sparseSent = true
        onSparseRef.current()
      }
      const onClick = (event: MouseEvent) => {
        const a = (event.target as HTMLElement | null)?.closest?.('a')
        if (!a) return
        const href = (a as HTMLAnchorElement).href
        if (!href || href.startsWith('javascript:') || href.startsWith('mailto:')) return
        event.preventDefault()
        event.stopPropagation()
        onNavigateRef.current(href)
      }
      doc.addEventListener('click', onClick, true)
    }

    iframe.addEventListener('load', bind)
    return () => {
      cancelled = true
      iframe.removeEventListener('load', bind)
    }
  }, [url, desktop, src])

  if (desktop) {
    return (
      <webview
        src={url}
        partition="persist:tomato"
        allowpopups={true}
        useragent="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
        className="h-full w-full"
      />
    )
  }

  return (
    <iframe
      ref={iframeRef}
      title={title}
      src={src}
      className="h-full w-full border-0 bg-white"
      sandbox={
        same
          ? 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox'
          : 'allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox'
      }
    />
  )
}
