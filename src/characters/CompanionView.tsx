import { useEffect, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { cn } from '../lib/cn'
import type { VisualAction, VisualKind } from '../lib/types'
import { CompanionRig, StageLights } from './CompanionRig'

function CameraLook({ y }: { y: number }) {
  const { camera } = useThree()
  useFrame(() => {
    camera.lookAt(0, y, 0)
  })
  return null
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n))
}

export function CompanionPortrait({
  who,
  className,
  pose = 'idle',
  alt,
}: {
  who: string
  className?: string
  pose?: VisualKind
  alt?: string
}) {
  const box = useRef<HTMLDivElement>(null)
  const [on, setOn] = useState(false)

  useEffect(() => {
    const el = box.current
    if (!el) return
    const io = new IntersectionObserver(([entry]) => setOn(entry.isIntersecting), { threshold: 0.12 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <div ref={box} className={cn('relative', className)} role="img" aria-label={alt || who}>
      {on && (
        <Canvas
          camera={{ position: [0.15, 1.32, 2.15], fov: 26 }}
          dpr={[1, 1.5]}
          gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
          style={{ background: 'transparent' }}
        >
          <StageLights />
          <CameraLook y={1.2} />
          <CompanionRig lookId={who} pose={pose} moving={false} lookX={0.15} lookY={-0.1} />
        </Canvas>
      )}
    </div>
  )
}

export function CompanionCrew({
  ids,
  className,
}: {
  ids: string[]
  className?: string
}) {
  return (
    <div className={cn('relative', className)}>
      <Canvas
        camera={{ position: [0, 1.2, 6.4], fov: 26 }}
        dpr={[1, 1.5]}
        gl={{ alpha: true, antialias: true }}
        style={{ background: 'transparent' }}
      >
        <StageLights />
        <CameraLook y={0.9} />
        {ids.map((id, i) => (
          <group key={id} position={[(i - (ids.length - 1) / 2) * 1.65, 0, 0]}>
            <CompanionRig
              lookId={id}
              pose="idle"
              moving={false}
              lookX={0}
              lookY={-0.08}
              phase={i * 0.9}
            />
          </group>
        ))}
      </Canvas>
    </div>
  )
}

export function CompanionLive({
  companionId,
  visual,
}: {
  companionId: string
  visual: VisualAction | null
}) {
  const x = visual?.x ?? 48
  const y = visual?.y ?? 42
  const kind: VisualKind = visual?.kind ?? 'idle'
  const left = clamp(x - (kind === 'think' ? 10 : 18), 1, 70)
  const top = clamp(y - (kind === 'look' ? 6 : 12), 1, 56)
  const [moving, setMoving] = useState(false)
  const prev = useRef({ left, top })

  useEffect(() => {
    const dist = Math.hypot(left - prev.current.left, top - prev.current.top)
    prev.current = { left, top }
    if (dist < 4) return
    setMoving(true)
    const timer = window.setTimeout(() => setMoving(false), 680)
    return () => window.clearTimeout(timer)
  }, [left, top])

  const lookX = clamp((x - left) / 22, -1, 1)
  const lookY = clamp((y - top) / 28, -1, 1)

  return (
    <div
      className="pointer-events-none absolute z-[21] h-72 w-52 transition-all duration-700 ease-out"
      style={{ left: `${left}%`, top: `${top}%` }}
    >
      <Canvas
        camera={{ position: [0.2, 1.2, 3.7], fov: 28 }}
        dpr={[1, 1.6]}
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
        style={{ background: 'transparent' }}
      >
        <StageLights />
        <CameraLook y={0.95} />
        <CompanionRig lookId={companionId} pose={kind} moving={moving} lookX={lookX} lookY={lookY} />
      </Canvas>
      {visual?.label && (
        <div className="absolute left-1/2 top-3 -translate-x-1/2 whitespace-nowrap rounded-full bg-ink/88 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-white shadow-md">
          {visual.label}
        </div>
      )}
    </div>
  )
}
