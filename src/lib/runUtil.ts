import { uid } from './cn'
import { hostname, parseOpenRequest } from './url'
import type { AgentEvent, BrowserController } from './types'

export function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export function halted(controller: BrowserController, onEvent: (event: AgentEvent) => void) {
  if (!controller.isCancelled()) return null
  onEvent({ type: 'visual', action: { kind: 'idle' } })
  onEvent({ type: 'text', text: 'Stopped. You took over.' })
  return 'Stopped. You took over.'
}

export async function followOpenRequest(
  task: string,
  controller: BrowserController,
  onEvent: (event: AgentEvent) => void,
): Promise<'opened' | 'stopped' | 'none'> {
  const dest = parseOpenRequest(task)
  if (!dest) return 'none'
  const host = hostname(dest.url)
  const already = controller.getActiveTab().url.replace(/\/$/, '') === dest.url.replace(/\/$/, '')
  if (already) return 'opened'
  const stepId = uid('step')
  onEvent({
    type: 'step',
    step: { id: stepId, kind: 'nav', label: dest.newTab ? `New tab ${host}` : `Opening ${host}`, status: 'running' },
  })
  onEvent({ type: 'visual', action: { kind: 'look', x: 48, y: 10, label: `Opening ${host}` } })
  await controller.playVisual({ kind: 'look', x: 48, y: 10, label: `Opening ${host}` })
  if (controller.isCancelled()) return 'stopped'
  if (dest.newTab) await controller.openTab(dest.url)
  else await controller.navigate(dest.url)
  await wait(700)
  const stop = halted(controller, onEvent)
  if (stop) return 'stopped'
  onEvent({ type: 'step-update', id: stepId, patch: { status: 'done', detail: dest.url } })
  return 'opened'
}

export async function emitAct(
  onEvent: (event: AgentEvent) => void,
  controller: BrowserController,
  label: string,
  action: import('./types').VisualAction,
) {
  const stepId = uid('step')
  onEvent({
    type: 'step',
    step: { id: stepId, kind: action.kind === 'scroll' ? 'nav' : action.kind === 'look' ? 'read' : 'act', label, status: 'running' },
  })
  onEvent({ type: 'visual', action })
  await controller.playVisual(action)
  const stop = halted(controller, onEvent)
  if (stop) return { stop, stepId }
  onEvent({ type: 'step-update', id: stepId, patch: { status: 'done' } })
  return { stop: null as string | null, stepId }
}
