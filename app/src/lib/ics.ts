export type IcsEvent = {
  title: string
  description?: string
  location?: string
  start: string // ISO string from input type="datetime-local"
  end?: string // ISO string from input type="datetime-local"
  allDay?: boolean
  timezone?: string // IANA TZ name (optional; if omitted, export as UTC)
  organizer?: { name?: string; email: string }
  attendees?: { name?: string; email: string; role?: string }[]
  alarmMinutesBefore?: number // legacy single alarm
  alarms?: number[] // multiple display alarms (minutes before)
  rrule?: {
    freq: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY'
    interval?: number
    count?: number
    until?: string
    byday?: string[] // e.g., ['MO','WE','FR']
    bymonthday?: number[] // e.g., [1,15,31]
    byhour?: number[] // 0-23
    byminute?: number[] // 0-59
  }
}

function pad(n: number) {
  return n < 10 ? `0${n}` : `${n}`
}

function toUtcBasic(date: Date) {
  return (
    date.getUTCFullYear().toString() +
    pad(date.getUTCMonth() + 1) +
    pad(date.getUTCDate()) +
    'T' +
    pad(date.getUTCHours()) +
    pad(date.getUTCMinutes()) +
    pad(date.getUTCSeconds()) +
    'Z'
  )
}

function toDateBasic(date: Date) {
  // YYYYMMDD for all-day events
  return (
    date.getFullYear().toString() + pad(date.getMonth() + 1) + pad(date.getDate())
  )
}

function foldLine(line: string) {
  // RFC 5545 counts UTF-8 octets, including the continuation space.
  const parts = []
  let part = ''
  let bytes = 0
  for (const char of line) {
    const code = char.codePointAt(0)!
    const width = code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4
    if (bytes + width > 75) {
      parts.push(part)
      part = ' '
      bytes = 1
    }
    part += char
    bytes += width
  }
  parts.push(part)
  return parts
}

function formatProperty(name: string, value: string) {
  return foldLine(`${name}:${value}`).join('\r\n')
}

export function buildIcs(event: IcsEvent) {
  const lines: string[] = []
  const now = new Date()
  const uid = `${now.getTime()}-${Math.random().toString(36).slice(2)}@ics-writer`

  lines.push('BEGIN:VCALENDAR')
  lines.push('VERSION:2.0')
  lines.push('PRODID:-//ics-writer//EN')
  lines.push('CALSCALE:GREGORIAN')
  lines.push('METHOD:PUBLISH')
  lines.push('BEGIN:VEVENT')
  lines.push(formatProperty('UID', uid))
  lines.push(formatProperty('DTSTAMP', toUtcBasic(now)))

  // Dates
  if (event.allDay) {
    const start = new Date(event.start)
    lines.push(formatProperty('DTSTART;VALUE=DATE', toDateBasic(start)))
    if (event.end) {
      // For all-day, DTEND is non-inclusive; if user selects same day, set next day
      const end = new Date(event.end)
      const nonInclusive = new Date(end)
      nonInclusive.setDate(end.getDate() + 1)
      lines.push(formatProperty('DTEND;VALUE=DATE', toDateBasic(nonInclusive)))
    }
  } else {
    const start = new Date(event.start)
    if (event.timezone) {
      const local = toZonedBasic(start, event.timezone)
      lines.push(formatProperty(`DTSTART;TZID=${escapeParam(event.timezone)}`, local))
      if (event.end) {
        const end = new Date(event.end)
        lines.push(formatProperty(`DTEND;TZID=${escapeParam(event.timezone)}`, toZonedBasic(end, event.timezone)))
      }
    } else {
      lines.push(formatProperty('DTSTART', toUtcBasic(start)))
      if (event.end) {
        const end = new Date(event.end)
        lines.push(formatProperty('DTEND', toUtcBasic(end)))
      }
    }
  }

  // Core fields
  lines.push(formatProperty('SUMMARY', escapeText(event.title)))
  if (event.description) {
    lines.push(formatProperty('DESCRIPTION', escapeText(event.description)))
  }
  if (event.location) {
    lines.push(formatProperty('LOCATION', escapeText(event.location)))
  }

  if (event.organizer) {
    const params = event.organizer.name ? `;CN=${escapeParam(event.organizer.name)}` : ''
    lines.push(formatProperty('ORGANIZER' + params, `MAILTO:${event.organizer.email}`))
  }

  if (event.attendees && event.attendees.length) {
    for (const att of event.attendees) {
      const params = [
        att.name ? `CN=${escapeParam(att.name)}` : undefined,
        att.role ? `ROLE=${escapeParam(att.role)}` : undefined,
        'PARTSTAT=NEEDS-ACTION',
        'RSVP=TRUE',
      ]
        .filter(Boolean)
        .join(';')
      lines.push(
        formatProperty('ATTENDEE' + (params ? ';' + params : ''), `MAILTO:${att.email}`),
      )
    }
  }

  // RRULE support
  if (event.rrule?.freq) {
    const RR: string[] = []
    RR.push(`FREQ=${event.rrule.freq}`)
    if (event.rrule.interval && event.rrule.interval > 1) RR.push(`INTERVAL=${Math.floor(event.rrule.interval)}`)
    if (event.rrule.count && event.rrule.count > 0) {
      RR.push(`COUNT=${Math.floor(event.rrule.count)}`)
    } else if (event.rrule.until) {
      RR.push(`UNTIL=${toUtcBasic(new Date(event.rrule.until))}`)
    }
    if (event.rrule.byday && event.rrule.byday.length) {
      RR.push(`BYDAY=${event.rrule.byday.join(',')}`)
    }
    if (event.rrule.bymonthday && event.rrule.bymonthday.length) {
      RR.push(`BYMONTHDAY=${event.rrule.bymonthday.join(',')}`)
    }
    if (event.rrule.byhour && event.rrule.byhour.length) {
      const hours = event.rrule.byhour.filter((n) => Number.isFinite(n) && n >= 0 && n <= 23).map((n) => Math.floor(n))
      if (hours.length) RR.push(`BYHOUR=${hours.join(',')}`)
    }
    if (event.rrule.byminute && event.rrule.byminute.length) {
      const minutes = event.rrule.byminute.filter((n) => Number.isFinite(n) && n >= 0 && n <= 59).map((n) => Math.floor(n))
      if (minutes.length) RR.push(`BYMINUTE=${minutes.join(',')}`)
    }
    lines.push(formatProperty('RRULE', RR.join(';')))
  }

  const alarms = (event.alarms && event.alarms.filter((m) => (m || 0) > 0)) || []
  if (alarms.length) {
    for (const m of alarms) {
      lines.push('BEGIN:VALARM')
      lines.push(formatProperty('TRIGGER', `-PT${Math.floor(m)}M`))
      lines.push('ACTION:DISPLAY')
      lines.push(formatProperty('DESCRIPTION', 'Reminder'))
      lines.push('END:VALARM')
    }
  } else if (event.alarmMinutesBefore && event.alarmMinutesBefore > 0) {
    lines.push('BEGIN:VALARM')
    lines.push(formatProperty('TRIGGER', `-PT${Math.floor(event.alarmMinutesBefore)}M`))
    lines.push('ACTION:DISPLAY')
    lines.push(formatProperty('DESCRIPTION', 'Reminder'))
    lines.push('END:VALARM')
  }

  lines.push('END:VEVENT')
  lines.push('END:VCALENDAR')

  return lines.join('\r\n') + '\r\n'
}

export function downloadIcs(filename: string, ics: string) {
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename.endsWith('.ics') ? filename : filename + '.ics'
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

function escapeText(text: string) {
  return text.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,|;/g, (m) => `\\${m}`)
}

function escapeParam(text: string) {
  return text.replace(/\\/g, '\\\\').replace(/,|;/g, (m) => `\\${m}`)
}

function toZonedBasic(date: Date, timeZone: string) {
  // Format components in a specific IANA timezone using Intl
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
  const parts = fmt.formatToParts(date)
  const get = (type: string) => parts.find((p) => p.type === type)?.value || '00'
  const yyyy = get('year')
  const MM = get('month')
  const dd = get('day')
  const hh = get('hour')
  const mm = get('minute')
  const ss = get('second')
  return `${yyyy}${MM}${dd}T${hh}${mm}${ss}`
}
