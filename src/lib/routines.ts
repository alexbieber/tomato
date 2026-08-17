import type { Routine } from './types'

function hourFrom(cadence: string) {
  const ampm = cadence.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)/i)
  if (ampm) {
    let h = Number(ampm[1])
    if (ampm[3].toLowerCase() === 'pm' && h < 12) h += 12
    if (ampm[3].toLowerCase() === 'am' && h === 12) h = 0
    return { h, m: Number(ampm[2] || 0) }
  }
  const clock = cadence.match(/\b(\d{1,2}):(\d{2})\b/)
  if (clock) return { h: Number(clock[1]), m: Number(clock[2]) }
  return { h: 8, m: 0 }
}

function delayMs(cadence: string) {
  const days = cadence.match(/in\s+(\d+)\s+days?/i)
  if (days) return Number(days[1]) * 24 * 60 * 60 * 1000
  const hours = cadence.match(/in\s+(\d+)\s+hours?/i)
  if (hours) return Number(hours[1]) * 60 * 60 * 1000
  return null
}

function matchesDay(cadence: string, day: number) {
  const t = cadence.toLowerCase()
  if (/\bhourly\b/.test(t)) return true
  if (/\bmonday\b/.test(t)) return day === 1
  if (/\btuesday\b/.test(t)) return day === 2
  if (/\bwednesday\b/.test(t)) return day === 3
  if (/\bthursday\b/.test(t)) return day === 4
  if (/\bfriday\b/.test(t)) return day === 5
  if (/\bsaturday\b/.test(t)) return day === 6
  if (/\bsunday\b/.test(t)) return day === 0
  if (/weekday/.test(t)) return day >= 1 && day <= 5
  return true
}

function sameLocalDay(a: number, b: number) {
  const da = new Date(a)
  const db = new Date(b)
  return da.getFullYear() === db.getFullYear() && da.getMonth() === db.getMonth() && da.getDate() === db.getDate()
}

export function dueRoutines(routines: Routine[], now = Date.now()) {
  const date = new Date(now)
  return routines.filter((r) => {
    if (!r.enabled) return false
    if (r.runAt) {
      if (now < r.runAt) return false
      return !r.lastRunAt || r.lastRunAt < r.runAt
    }
    const delay = delayMs(r.cadence)
    if (delay != null) {
      const start = r.lastRunAt
      if (!start) return false
      return now - start >= delay
    }
    const t = r.cadence.toLowerCase()
    if (/\bhourly\b/.test(t)) {
      return !r.lastRunAt || now - r.lastRunAt >= 60 * 60 * 1000
    }
    if (!matchesDay(r.cadence, date.getDay())) return false
    const { h, m } = hourFrom(r.cadence)
    const past = date.getHours() > h || (date.getHours() === h && date.getMinutes() >= m)
    if (!past) return false
    if (r.lastRunAt && sameLocalDay(r.lastRunAt, now)) return false
    return true
  })
}
