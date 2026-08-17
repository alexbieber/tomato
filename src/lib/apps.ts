import { store } from './storage'
import type { BrowserController } from './types'

export function connectedApps() {
  return store.connections().filter((c) => c.connected)
}

export function appForJob(job: string) {
  const apps = connectedApps()
  if (/outreach|lead|crm|contact|candidate/i.test(job)) {
    return apps.find((a) => /hubspot|attio|ashby|gmail|salesforce/i.test(a.id || a.name))
  }
  if (/sheet|csv|research|leads/i.test(job)) return apps.find((a) => /sheets/i.test(a.id || a.name))
  if (/meeting|brief|calendar/i.test(job)) return apps.find((a) => /calendar/i.test(a.id || a.name))
  if (/slack|follow-up/i.test(job)) return apps.find((a) => /slack/i.test(a.id || a.name))
  return apps[0]
}

export async function draftToApp(
  controller: BrowserController,
  appName: string,
  title: string,
  body: string,
): Promise<{ ok: boolean; detail: string }> {
  const app = connectedApps().find((a) => a.name.toLowerCase() === appName.toLowerCase() || a.id === appName.toLowerCase())
  if (!app) return { ok: false, detail: `${appName} is not connected. Connect it in the sidebar first.` }
  const ok = await controller.requestConfirm(`Draft to ${app.name}: ${title}? Nothing sends until you paste or export it.`)
  if (!ok) return { ok: false, detail: `Skipped ${app.name}.` }
  controller.saveArtifact('note', `[${app.name}] ${title}`, body)
  return { ok: true, detail: `Saved a ${app.name} draft as an artifact. Review it — Tomato does not send or write to ${app.name} by itself.` }
}
