import { Loader2, MessageSquare, Square } from 'lucide-react'
import { CompanionLive, CompanionPortrait } from '../characters/CompanionView'
import type { VisualAction } from '../lib/types'

export function AgentStage({
  running,
  visual,
  label,
  companionId,
  companionName,
  confirm,
  onApprove,
  onSkip,
  onStop,
  onChat,
  onTakeOver,
}: {
  running: boolean
  visual: VisualAction | null
  label: string
  companionId: string
  companionName: string
  confirm?: string | null
  onApprove?: () => void
  onSkip?: () => void
  onStop: () => void
  onChat: () => void
  onTakeOver: () => void
}) {
  if (!running && (!visual || visual.kind === 'idle') && !confirm) return null
  const x = visual?.x ?? 48
  const y = visual?.y ?? 42
  const clicking = visual?.kind === 'click'

  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      {visual?.kind === 'highlight' && (
        <div
          className="absolute rounded-md border-2 border-tomato bg-tomato/10 shadow-[0_0_0_1px_rgb(224_60_40_/_0.25)] transition-all duration-500"
          style={{
            left: `${x - (visual.w ?? 36) / 2}%`,
            top: `${y - (visual.h ?? 18) / 2}%`,
            width: `${visual.w ?? 36}%`,
            height: `${visual.h ?? 18}%`,
          }}
        />
      )}
      <div
        className="agent-cursor absolute z-10 transition-all duration-500 ease-out"
        style={{ left: `${x}%`, top: `${y}%` }}
      >
        <div className={clicking ? 'scale-90' : undefined}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <path d="M4 3l7 17 2.2-6.3L20 12 4 3Z" fill="#E03C28" stroke="#1C1412" strokeWidth="1.2" />
          </svg>
          {clicking && <span className="agent-ripple" />}
        </div>
      </div>
      <CompanionLive companionId={companionId} visual={visual} />
      <div className="pointer-events-auto absolute bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full bg-tomato px-3 py-2 text-[12px] font-medium text-white shadow-lg">
        <CompanionPortrait who={companionId} pose={visual?.kind || 'look'} className="h-8 w-8 overflow-hidden rounded-full bg-white/15" />
        <span>Controlled by {companionName}</span>
        <span className="hidden max-w-[220px] items-center gap-1 truncate rounded-full bg-white/15 px-2 py-0.5 sm:inline-flex">
          <Loader2 size={11} className="animate-spin" />
          {confirm || visual?.label || label}
        </span>
        {confirm ? (
          <>
            <button type="button" onClick={onApprove} className="rounded-full bg-white px-2 py-0.5 text-tomato hover:bg-cream">
              Approve
            </button>
            <button type="button" onClick={onSkip} className="rounded-full bg-white/15 px-2 py-0.5 hover:bg-white/25">
              Skip
            </button>
          </>
        ) : (
          <button type="button" onClick={onTakeOver} className="rounded-full bg-white/15 px-2 py-0.5 hover:bg-white/25">
            Take over
          </button>
        )}
        <button type="button" onClick={onChat} className="rounded-full bg-white/15 p-1 hover:bg-white/25" aria-label="Open chat">
          <MessageSquare size={12} />
        </button>
        <button type="button" onClick={onStop} className="rounded-full bg-white/15 p-1 hover:bg-white/25" aria-label="Stop">
          <Square size={10} />
        </button>
      </div>
    </div>
  )
}

export function scrollPageFrame(frame: HTMLElement | null, kind: VisualAction['kind']) {
  if (kind !== 'scroll' && kind !== 'look') return
  const iframe = frame instanceof HTMLIFrameElement ? frame : frame?.querySelector('iframe')
  try {
    iframe?.contentWindow?.scrollBy({ top: kind === 'scroll' ? 420 : 80, behavior: 'smooth' })
  } catch {
    /* cross-origin */
  }
  const webview = frame?.querySelector('webview') as { executeJavaScript?: (code: string) => void } | null
  webview?.executeJavaScript?.(
    `window.scrollBy({ top: ${kind === 'scroll' ? 420 : 80}, behavior: 'smooth' })`,
  )
}
