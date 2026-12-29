function pad(n) { return n < 10 ? `0${n}` : `${n}` }
function toUtcBasic(date) {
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
function toDateBasic(date) {
  return date.getFullYear().toString() + pad(date.getMonth() + 1) + pad(date.getDate())
}
function foldLine(line) {
  // RFC 5545 counts UTF-8 octets, including the continuation space.
  const parts = []
  let part = ''
  let bytes = 0
  for (const char of line) {
    const code = char.codePointAt(0)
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
function fmt(name, value) { return foldLine(`${name}:${value}`).join('\r\n') }
function escText(text) { return String(text).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/[;,]/g, (m) => `\\${m}`) }

function buildIcs({ title, description, location, start, end, allDay, alarmMinutesBefore, alarms, organizer, attendees }) {
  const now = new Date()
  const lines = []
  const uid = `${now.getTime()}-${Math.random().toString(36).slice(2)}@frontend-demo`
  lines.push('BEGIN:VCALENDAR')
  lines.push('VERSION:2.0')
  lines.push('PRODID:-//ics-writer//EN')
  lines.push('CALSCALE:GREGORIAN')
  lines.push('METHOD:PUBLISH')
  lines.push('BEGIN:VEVENT')
  lines.push(fmt('UID', uid))
  lines.push(fmt('DTSTAMP', toUtcBasic(now)))
  if (allDay) {
    const s = new Date(start)
    lines.push(fmt('DTSTART;VALUE=DATE', toDateBasic(s)))
    if (end) {
      const e = new Date(end)
      const nonInclusive = new Date(e)
      nonInclusive.setDate(e.getDate() + 1)
      lines.push(fmt('DTEND;VALUE=DATE', toDateBasic(nonInclusive)))
    }
  } else {
    const s = new Date(start)
    lines.push(fmt('DTSTART', toUtcBasic(s)))
    if (end) lines.push(fmt('DTEND', toUtcBasic(new Date(end))))
  }
  lines.push(fmt('SUMMARY', escText(title)))
  if (description) lines.push(fmt('DESCRIPTION', escText(description)))
  if (location) lines.push(fmt('LOCATION', escText(location)))
  if (organizer?.email) {
    const params = organizer?.name ? `;CN=${organizer.name.replace(/[;,]/g, (m)=>'\\'+m)}` : ''
    lines.push(fmt('ORGANIZER' + params, `MAILTO:${organizer.email}`))
  }
  if (Array.isArray(attendees) && attendees.length) {
    for (const att of attendees) {
      const params = [
        att?.name ? `CN=${att.name.replace(/[;,]/g, (m)=>'\\'+m)}` : null,
        att?.role ? `ROLE=${att.role.replace(/[;,]/g, (m)=>'\\'+m)}` : null,
        'PARTSTAT=NEEDS-ACTION',
        'RSVP=TRUE',
      ].filter(Boolean).join(';')
      lines.push(fmt('ATTENDEE' + (params ? ';' + params : ''), `MAILTO:${att.email}`))
    }
  }
  const arr = Array.isArray(alarms) && alarms.length ? alarms : (alarmMinutesBefore && alarmMinutesBefore > 0 ? [alarmMinutesBefore] : [])
  for (const m of arr) {
    lines.push('BEGIN:VALARM')
    lines.push(fmt('TRIGGER', `-PT${Math.floor(m)}M`))
    lines.push('ACTION:DISPLAY')
    lines.push(fmt('DESCRIPTION', 'Reminder'))
    lines.push('END:VALARM')
  }
  lines.push('END:VEVENT')
  lines.push('END:VCALENDAR')
  return lines.join('\r\n') + '\r\n'
}

async function main() {
  const start = new Date()
  start.setHours(start.getHours() + 1, 0, 0, 0)
  const end = new Date(start)
  end.setHours(end.getHours() + 1)

  const ics = buildIcs({
    title: 'Frontend Only Event',
    description: 'Generated without any backend',
    location: 'Online',
    start: start.toISOString(),
    end: end.toISOString(),
    allDay: false,
    alarms: [10, 30],
    timezone: 'Asia/Shanghai',
    rrule: { freq: 'WEEKLY', count: 4, byday: ['MO','WE','FR'] },
    organizer: { name: 'Alice', email: 'alice@example.com' },
    attendees: [
      { name: 'Bob', email: 'bob@example.com', role: 'REQ-PARTICIPANT' },
      { name: 'Carol', email: 'carol@example.com' },
    ],
  })

  const fs = await import('node:fs/promises')
  await fs.writeFile('frontend-only-demo.ics', ics, 'utf8')
  console.log('Saved frontend-only-demo.ics, length:', ics.length)
}

main().catch((e) => { console.error(e); process.exit(1) })
