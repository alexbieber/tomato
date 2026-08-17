import { useMemo, type ReactNode } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { cn } from '../lib/cn'

type Block =
  | { type: 'h'; level: 1 | 2 | 3; text: string }
  | { type: 'p'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'pre'; text: string }
  | { type: 'quote'; text: string }
  | { type: 'note'; text: string }

function parseRow(line: string) {
  return line
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((c) => c.trim())
}

function parseBlocks(md: string): Block[] {
  const lines = md.replace(/\r\n/g, '\n').split('\n')
  const blocks: Block[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) {
      i += 1
      continue
    }
    if (line.startsWith('```')) {
      const buf: string[] = []
      i += 1
      while (i < lines.length && !lines[i].startsWith('```')) {
        buf.push(lines[i])
        i += 1
      }
      i += 1
      blocks.push({ type: 'pre', text: buf.join('\n') })
      continue
    }
    const heading = line.match(/^(#{1,3})\s+(.+)$/)
    if (heading) {
      blocks.push({ type: 'h', level: heading[1].length as 1 | 2 | 3, text: heading[2].trim() })
      i += 1
      continue
    }
    if (/^[-*] /.test(line)) {
      const items: string[] = []
      while (i < lines.length && /^[-*] /.test(lines[i])) {
        items.push(lines[i].replace(/^[-*] /, ''))
        i += 1
      }
      blocks.push({ type: 'ul', items })
      continue
    }
    if (/^\d+\.\s/.test(line)) {
      const items: string[] = []
      while (i < lines.length && /^\d+\.\s/.test(lines[i])) {
        items.push(lines[i].replace(/^\d+\.\s/, ''))
        i += 1
      }
      blocks.push({ type: 'ol', items })
      continue
    }
    if (line.trim().startsWith('|') && lines[i + 1]?.includes('---')) {
      const headers = parseRow(line)
      i += 2
      const rows: string[][] = []
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(parseRow(lines[i]))
        i += 1
      }
      blocks.push({ type: 'table', headers, rows })
      continue
    }
    if (line.startsWith('> ')) {
      const buf: string[] = []
      while (i < lines.length && lines[i].startsWith('> ')) {
        buf.push(lines[i].replace(/^>\s?/, ''))
        i += 1
      }
      blocks.push({ type: 'quote', text: buf.join(' ') })
      continue
    }
    if (/^_[^_].*_$/.test(line.trim()) || /^\*.*\*$/.test(line.trim())) {
      blocks.push({ type: 'note', text: line.trim().replace(/^[_*]|[_*]$/g, '') })
      i += 1
      continue
    }
    const buf: string[] = [line]
    i += 1
    while (i < lines.length && lines[i].trim() && !/^(#{1,3}\s|[-*] |\d+\.\s|```|> )/.test(lines[i]) && !lines[i].trim().startsWith('|')) {
      buf.push(lines[i])
      i += 1
    }
    blocks.push({ type: 'p', text: buf.join(' ').replace(/\*\*(.+?)\*\*/, '**$1**') })
  }
  return blocks
}

function Inline({ text }: { text: string }) {
  const parts: ReactNode[] = []
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g
  let last = 0
  let match: RegExpExecArray | null
  let key = 0
  while ((match = re.exec(text))) {
    if (match.index > last) parts.push(text.slice(last, match.index))
    const token = match[0]
    if (token.startsWith('**')) {
      parts.push(
        <strong key={key} className="font-semibold text-ink">
          {token.slice(2, -2)}
        </strong>,
      )
    } else if (token.startsWith('`')) {
      parts.push(
        <code key={key} className="rounded bg-black/5 px-1 py-0.5 font-mono text-[11px]">
          {token.slice(1, -1)}
        </code>,
      )
    } else {
      const link = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
      if (link) {
        parts.push(
          <a key={key} href={link[2]} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 text-tomato-dark underline-offset-2 hover:underline">
            {link[1]}
            <ArrowUpRight size={10} />
          </a>,
        )
      }
    }
    key += 1
    last = match.index + token.length
  }
  if (last < text.length) parts.push(text.slice(last))
  return <>{parts}</>
}

function looksLikeUrl(text: string) {
  return /^(https?:\/\/)?[\w.-]+\.[a-z]{2,}(\/\S*)?$/i.test(text.trim())
}

export function ResultBody({ text }: { text: string }) {
  const blocks = useMemo(() => parseBlocks(text.trim()), [text])
  if (!blocks.length) return null

  let source: string | null = null
  let rest = blocks
  if (blocks[0]?.type === 'h' && blocks[0].level === 1 && blocks[1]?.type === 'p' && looksLikeUrl(blocks[1].text)) {
    source = blocks[1].text
    rest = [blocks[0], ...blocks.slice(2)]
  } else if (blocks[0]?.type === 'p' && /^\*\*.+\*\*$/.test(blocks[0].text) && blocks[1]?.type === 'p' && looksLikeUrl(blocks[1].text)) {
    source = blocks[1].text
    rest = [{ type: 'h', level: 1, text: blocks[0].text.replace(/\*\*/g, '') }, ...blocks.slice(2)]
  }

  const slideHeads = rest.filter((b) => b.type === 'h' && b.level === 2)
  const isDeck = /deck|slide /i.test(text) && slideHeads.length >= 3

  if (isDeck) {
    const slides: { title: string; body: string }[] = []
    let current: { title: string; body: string } | null = null
    for (const block of rest) {
      if (block.type === 'h' && block.level === 1) continue
      if (block.type === 'h' && block.level === 2) {
        if (current) slides.push(current)
        current = { title: block.text, body: '' }
        continue
      }
      if (!current) continue
      if (block.type === 'p' || block.type === 'note' || block.type === 'quote') current.body += (current.body ? '\n' : '') + block.text
      if (block.type === 'ul' || block.type === 'ol') current.body += (current.body ? '\n' : '') + block.items.map((x) => `• ${x}`).join('\n')
    }
    if (current) slides.push(current)
    return (
      <div className="space-y-3">
        {rest[0]?.type === 'h' && rest[0].level === 1 && (
          <h3 className="font-display text-[22px] leading-tight">{rest[0].text}</h3>
        )}
        <div className="flex snap-x gap-3 overflow-x-auto pb-2">
          {slides.map((s, i) => (
            <article key={i} className="h-48 w-[220px] shrink-0 snap-start rounded-2xl border border-line bg-cream p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-ink-soft">Slide {i + 1}</div>
              <div className="mt-1 text-[13px] font-semibold">{s.title}</div>
              <p className="mt-2 line-clamp-6 whitespace-pre-wrap text-[11px] text-ink-soft">{s.body}</p>
            </article>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {rest.map((block, i) => {
        if (block.type === 'h' && block.level === 1) {
          return (
            <header key={i} className="border-b border-line pb-3">
              <h3 className="font-display text-[22px] leading-tight text-ink">{block.text}</h3>
              {source && <p className="mt-1 truncate text-[11px] text-ink-soft">{source}</p>}
            </header>
          )
        }
        if (block.type === 'h') {
          return (
            <h4 key={i} className="pt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-soft">
              {block.text}
            </h4>
          )
        }
        if (block.type === 'ol') {
          return (
            <ol key={i} className="space-y-1.5">
              {block.items.map((item, n) => (
                <li key={n} className="flex gap-2.5 rounded-xl bg-cream px-2.5 py-2">
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-tomato text-[10px] font-bold text-white">
                    {n + 1}
                  </span>
                  <span className="text-[13px] leading-snug">
                    <Inline text={item} />
                  </span>
                </li>
              ))}
            </ol>
          )
        }
        if (block.type === 'ul') {
          const prices = block.items.every((item) => /\$/.test(item))
          if (prices) {
            return (
              <div key={i} className="flex flex-wrap gap-1.5">
                {block.items.map((item, n) => (
                  <span key={n} className="rounded-full bg-ink px-2.5 py-1 text-[12px] font-semibold text-cream">
                    <Inline text={item.replace(/^[-]\s*/, '')} />
                  </span>
                ))}
              </div>
            )
          }
          return (
            <ul key={i} className="space-y-1.5">
              {block.items.map((item, n) => (
                <li key={n} className="flex gap-2 rounded-xl border border-line bg-paper px-2.5 py-2 text-[13px] leading-snug">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-tomato" />
                  <span>
                    <Inline text={item} />
                  </span>
                </li>
              ))}
            </ul>
          )
        }
        if (block.type === 'table') {
          return (
            <div key={i} className="overflow-x-auto rounded-xl border border-line">
              <table className="w-full min-w-[240px] border-collapse text-left text-[12px]">
                <thead className="bg-cream">
                  <tr>
                    {block.headers.map((h) => (
                      <th key={h} className="px-2.5 py-2 font-semibold text-ink">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {block.rows.map((row, r) => (
                    <tr key={r} className={cn(r % 2 === 0 ? 'bg-paper' : 'bg-cream/60')}>
                      {row.map((cell, c) => (
                        <td key={c} className="px-2.5 py-2 align-top">
                          <Inline text={cell} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        }
        if (block.type === 'pre') {
          return (
            <pre key={i} className="overflow-x-auto rounded-xl bg-night px-3 py-2.5 font-mono text-[11px] leading-relaxed text-cream">
              {block.text}
            </pre>
          )
        }
        if (block.type === 'quote') {
          return (
            <blockquote key={i} className="rounded-xl border-l-2 border-tomato bg-tomato/10 px-3 py-2 text-[13px] leading-snug">
              <Inline text={block.text} />
            </blockquote>
          )
        }
        if (block.type === 'note') {
          return (
            <p key={i} className="text-[11px] leading-relaxed text-ink-soft">
              {block.text}
            </p>
          )
        }
        return (
          <p key={i} className="text-[13px] leading-relaxed text-ink">
            <Inline text={block.text} />
          </p>
        )
      })}
    </div>
  )
}
