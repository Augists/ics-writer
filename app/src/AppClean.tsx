import { useMemo, useState } from 'react'
import './App.css'
import { Button } from './components/ui/button'
import { Input } from './components/ui/input'
import { Label } from './components/ui/label'
import { Textarea } from './components/ui/textarea'
import { Switch } from './components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './components/ui/select'
import { buildIcs, downloadIcs, type IcsEvent } from './lib/ics'

type Mode = 'client' | 'builder'

export default function App() {
  const [mode, setMode] = useState<Mode>('client')
  return (
    <div className="container">
      <header>
        <h1>ICS Writer</h1>
        <p className="muted">创建并分享你的日历 .ics 文件</p>
      </header>

      <nav className="mode-switch">
        <button className={mode === 'client' ? 'active' : ''} onClick={() => setMode('client')}>客户端生成</button>
        <button className={mode === 'builder' ? 'active' : ''} onClick={() => setMode('builder')}>构建模式（纯前端）</button>
      </nav>

      {mode === 'client' ? <ClientForm /> : <BuilderForm />}

      <footer>
        <span className="muted">Made with React</span>
      </footer>
    </div>
  )
}

function ClientForm() {
  const [title, setTitle] = useState('New Event')
  const [description, setDescription] = useState('')
  const [location, setLocation] = useState('')
  const [start, setStart] = useState<string>(() => defaultStart())
  const [end, setEnd] = useState<string>(() => defaultEnd())
  const [allDay, setAllDay] = useState(false)
  const [timezone, setTimezone] = useState<string>('')
  const [repeat, setRepeat] = useState(false)
  const [freq, setFreq] = useState<'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY'>('WEEKLY')
  const [interval, setInterval] = useState(1)
  const [count, setCount] = useState(0)
  const [until, setUntil] = useState('')
  const [byDays, setByDays] = useState<string[]>([])
  const [mdInput, setMdInput] = useState<number>(1)
  const [byMonthDays, setByMonthDays] = useState<number[]>([])
  const [hInput, setHInput] = useState<number>(new Date().getHours())
  const [byHours, setByHours] = useState<number[]>([])
  const [mInput, setMInput] = useState<number>(0)
  const [byMinutes, setByMinutes] = useState<number[]>([])
  const [alarm, setAlarm] = useState(0)
  const [alarms, setAlarms] = useState<number[]>([])
  const [orgName, setOrgName] = useState('')
  const [orgEmail, setOrgEmail] = useState('')
  const [attendees, setAttendees] = useState<{ name?: string; email: string; role?: string }[]>([])

  const updateAttendee = (idx: number, next: { name?: string; email: string; role?: string }) =>
    setAttendees((prev) => prev.map((v, i) => (i === idx ? next : v)))

  const event: IcsEvent = useMemo(() => ({
    title,
    description: description || undefined,
    location: location || undefined,
    start,
    end: end || undefined,
    allDay,
    timezone: timezone || undefined,
    rrule: repeat ? {
      freq,
      interval: interval > 1 ? interval : undefined,
      count: count > 0 ? count : undefined,
      until: until || undefined,
      byday: byDays.length ? byDays : undefined,
      bymonthday: byMonthDays.length ? byMonthDays : undefined,
      byhour: byHours.length ? byHours : undefined,
      byminute: byMinutes.length ? byMinutes : undefined,
    } : undefined,
    alarmMinutesBefore: alarm || undefined,
    alarms: alarms.length ? alarms : undefined,
    organizer: orgEmail ? { name: orgName || undefined, email: orgEmail } : undefined,
    attendees: attendees.length ? attendees : undefined,
  }), [title, description, location, start, end, allDay, timezone, repeat, freq, interval, count, until, byDays, byMonthDays, byHours, byMinutes, alarm, alarms, orgName, orgEmail, attendees])

  const ics = useMemo(() => buildIcs(event), [event])
  const timeOk = start.length > 0 && (!end || end >= start)
  const emailOk = (e: string) => !e || isValidEmail(e)
  const attendeesEmailOk = attendees.every((a) => !a.email || isValidEmail(a.email))
  const canDownload = title.trim().length > 0 && timeOk && emailOk(orgEmail) && attendeesEmailOk

  return (
    <section className="card">
      <div className="glow-line" />
      <div className="light-orb" />

      <div className="grid">
        <label>
          <Label>标题</Label>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="例如：团队例会" />
        </label>
        <label>
          <Label>地点</Label>
          <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="例如：会议室A 或 Zoom 链接" />
        </label>
        <label className="full">
          <Label>描述</Label>
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="可选：补充说明" rows={3} />
        </label>

        <label>
          <Label>开始时间</Label>
          <Input className={!timeOk ? 'error' : ''} type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} />
        </label>
        <label>
          <Label>结束时间</Label>
          <Input className={!timeOk ? 'error' : ''} type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} />
        </label>
        {!timeOk && <div className="full"><small className="error">开始时间必须早于或等于结束时间</small></div>}

        <label className="inline" style={{ display: 'flex', alignItems: 'center', gap: '.6rem' }}>
          <Switch checked={allDay} onCheckedChange={(v) => setAllDay(!!v)} />
          <Label>全天事件</Label>
        </label>

        {!allDay && (
          <label>
            <Label>时区（可选）</Label>
            <Select value={timezone} onValueChange={(v) => setTimezone(v)}>
              <SelectTrigger className="w-full"><SelectValue placeholder={browserTZ()} /></SelectTrigger>
              <SelectContent>
                {timezones().map((tz) => (<SelectItem key={tz} value={tz}>{tz}</SelectItem>))}
              </SelectContent>
            </Select>
          </label>
        )}

        <div className="full">
          <Label>提醒（分钟，支持多个）</Label>
          <div className="actions" style={{ gap: '.5rem' }}>
            <Input type="number" min={0} value={alarm} onChange={(e) => setAlarm(Number(e.target.value) || 0)} style={{ width: '10rem' }} />
            <Button onClick={() => setAlarms((prev) => (alarm > 0 ? Array.from(new Set([...prev, Math.floor(alarm)])) : prev))}>添加</Button>
          </div>
          <div className="actions" style={{ flexWrap: 'wrap', gap: '.5rem', marginTop: '.5rem' }}>
            {alarms.map((m, i) => (<Button key={i} onClick={() => setAlarms((prev) => prev.filter((v) => v !== m))}>{m} 分钟 ×</Button>))}
          </div>
        </div>

        <label className="inline" style={{ display: 'flex', alignItems: 'center', gap: '.6rem' }}>
          <Switch checked={repeat} onCheckedChange={(v) => setRepeat(!!v)} />
          <Label>重复事件</Label>
        </label>
        {repeat && (
          <div className="full" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '0.75rem' }}>
            <div>
              <Label>频率</Label>
              <Select value={freq} onValueChange={(v) => setFreq(v as any)}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="DAILY">每天</SelectItem>
                  <SelectItem value="WEEKLY">每周</SelectItem>
                  <SelectItem value="MONTHLY">每月</SelectItem>
                  <SelectItem value="YEARLY">每年</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>间隔</Label>
              <Input type="number" min={1} value={interval} onChange={(e) => setInterval(Math.max(1, Number(e.target.value) || 1))} />
            </div>
            <div>
              <Label>重复次数（或填写下方“直至”）</Label>
              <Input type="number" min={0} value={count} onChange={(e) => setCount(Math.max(0, Number(e.target.value) || 0))} />
            </div>
            <div>
              <Label>直至（UTC）</Label>
              <Input type="datetime-local" value={until} onChange={(e) => setUntil(e.target.value)} />
            </div>
          </div>
        )}
        {repeat && freq === 'WEEKLY' && (
          <div className="full" style={{ marginTop: '.5rem' }}>
            <Label>按周几（可多选）</Label>
            <div className="actions" style={{ flexWrap: 'wrap', gap: '.5rem' }}>
              {weekdays().map((d) => (
                <Button key={d.code} className={byDays.includes(d.code) ? 'chip chip--selected' : 'chip'} onClick={() => setByDays((prev) => (prev.includes(d.code) ? prev.filter((v) => v !== d.code) : [...prev, d.code]))}>{d.label}</Button>
              ))}
            </div>
          </div>
        )}
        {repeat && freq === 'MONTHLY' && (
          <div className="full" style={{ marginTop: '.5rem' }}>
            <Label>按月日（1-31，可多选）</Label>
            <div className="actions" style={{ gap: '.5rem' }}>
              <Input type="number" min={1} max={31} value={mdInput} onChange={(e) => setMdInput(Math.min(31, Math.max(1, Number(e.target.value) || 1)))} style={{ width: '8rem' }} />
              <Button onClick={() => setByMonthDays((prev) => (mdInput >= 1 && mdInput <= 31 && !prev.includes(mdInput) ? [...prev, Math.floor(mdInput)] : prev))}>添加</Button>
            </div>
            <div className="actions" style={{ flexWrap: 'wrap', gap: '.5rem', marginTop: '.5rem' }}>
              {byMonthDays.map((n, i) => (
                <Button key={i} className='chip chip--selected' onClick={() => setByMonthDays((prev) => prev.filter((v) => v !== n))}>{n} 日 ×</Button>
              ))}
            </div>
          </div>
        )}
        {repeat && (
          <div className="full" style={{ marginTop: '.5rem' }}>
            <Label>按小时（0-23，可多选）</Label>
            <div className="actions" style={{ gap: '.5rem' }}>
              <Input type="number" min={0} max={23} value={hInput} onChange={(e) => setHInput(Math.min(23, Math.max(0, Number(e.target.value) || 0)))} style={{ width: '8rem' }} />
              <Button onClick={() => setByHours((prev) => (hInput >= 0 && hInput <= 23 && !prev.includes(hInput) ? [...prev, Math.floor(hInput)] : prev))}>添加</Button>
            </div>
            <div className="actions" style={{ flexWrap: 'wrap', gap: '.5rem', marginTop: '.5rem' }}>
              {byHours.map((n, i) => (<Button key={i} className='chip chip--selected' onClick={() => setByHours((prev) => prev.filter((v) => v !== n))}>{n} 时 ×</Button>))}
            </div>
          </div>
        )}
        {repeat && (
          <div className="full" style={{ marginTop: '.5rem' }}>
            <Label>按分钟（0-59，可多选）</Label>
            <div className="actions" style={{ gap: '.5rem' }}>
              <Input type="number" min={0} max={59} value={mInput} onChange={(e) => setMInput(Math.min(59, Math.max(0, Number(e.target.value) || 0)))} style={{ width: '8rem' }} />
              <Button onClick={() => setByMinutes((prev) => (mInput >= 0 && mInput <= 59 && !prev.includes(mInput) ? [...prev, Math.floor(mInput)] : prev))}>添加</Button>
            </div>
            <div className="actions" style={{ flexWrap: 'wrap', gap: '.5rem', marginTop: '.5rem' }}>
              {byMinutes.map((n, i) => (<Button key={i} className='chip chip--selected' onClick={() => setByMinutes((prev) => prev.filter((v) => v !== n))}>{n} 分钟 ×</Button>))}
            </div>
          </div>
        )}
      </div>

      <div className="actions">
        <Button disabled={!canDownload} onClick={() => downloadIcs(makeFileName(title), ics)}>下载 .ics</Button>
        {!canDownload && <small className="muted">请填写标题和有效时间</small>}
      </div>

      <h3 className="section-title" style={{ marginTop: '1rem' }}>组织者与参与者</h3>
      <hr className="divider" />
      <div className="grid" style={{ marginTop: '0.5rem' }}>
        <label>
          <Label>组织者姓名</Label>
          <Input value={orgName} onChange={(e) => setOrgName(e.target.value)} />
        </label>
        <label>
          <Label>组织者邮箱</Label>
          <Input className={!!orgEmail && !isValidEmail(orgEmail) ? 'error' : ''} value={orgEmail} onChange={(e) => setOrgEmail(e.target.value)} placeholder="name@example.com" />
        </label>
        {!!orgEmail && !isValidEmail(orgEmail) && <div className="full"><small className="error">邮箱格式不正确</small></div>}

        <div className="full">
          <span className="muted">参与者</span>
          {attendees.map((a, idx) => (
            <div key={idx} className="actions" style={{ gap: '0.5rem', marginTop: '0.5rem' }}>
              <Input style={{ flex: 1 }} placeholder="姓名（可选）" value={a.name || ''} onChange={(e) => updateAttendee(idx, { ...a, name: e.target.value || undefined })} />
              <Input className={!!a.email && !isValidEmail(a.email) ? 'error' : ''} style={{ flex: 1 }} placeholder="邮箱" value={a.email} onChange={(e) => updateAttendee(idx, { ...a, email: e.target.value })} />
              {!!a.email && !isValidEmail(a.email) && <small className="error">无效邮箱</small>}
              <Select value={a.role || ''} onValueChange={(val) => updateAttendee(idx, { ...a, role: val || undefined })}>
                <SelectTrigger className="w-[11rem]"><SelectValue placeholder="选择角色" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="">无</SelectItem>
                  <SelectItem value="REQ-PARTICIPANT">必需</SelectItem>
                  <SelectItem value="OPT-PARTICIPANT">可选</SelectItem>
                  <SelectItem value="NON-PARTICIPANT">旁听</SelectItem>
                  <SelectItem value="CHAIR">主持</SelectItem>
                </SelectContent>
              </Select>
              <Button onClick={() => setAttendees((prev) => prev.filter((_, i) => i !== idx))}>删除</Button>
            </div>
          ))}
          <div className="actions" style={{ marginTop: '0.5rem' }}>
            <Button onClick={() => setAttendees((prev) => [...prev, { name: '', email: '', role: '' }])}>添加参与者</Button>
          </div>
        </div>
      </div>
    </section>
  )
}

function BuilderForm() {
  const [step, setStep] = useState(1)
  const d0: any = (() => { try { return JSON.parse(localStorage.getItem('ics-builder-draft') || '{}') } catch { return {} } })()
  const [title, setTitle] = useState(d0.title || 'New Event (Builder)')
  const [description, setDescription] = useState(d0.description || '')
  const [location, setLocation] = useState(d0.location || '')
  const [start, setStart] = useState<string>(d0.start || defaultStart())
  const [end, setEnd] = useState<string>(d0.end || defaultEnd())
  const [allDay, setAllDay] = useState<boolean>(!!d0.allDay)
  const [timezone, setTimezone] = useState<string>(d0.timezone || '')
  const [repeat, setRepeat] = useState<boolean>(!!d0.rrule)
  const [freq, setFreq] = useState<'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY'>(d0.rrule?.freq || 'WEEKLY')
  const [interval, setInterval] = useState<number>(d0.rrule?.interval || 1)
  const [count, setCount] = useState<number>(d0.rrule?.count || 0)
  const [until, setUntil] = useState<string>(d0.rrule?.until || '')
  const [byDays, setByDays] = useState<string[]>(d0.rrule?.byday || [])
  const [mdInput, setMdInput] = useState<number>(1)
  const [byMonthDays, setByMonthDays] = useState<number[]>(d0.rrule?.bymonthday || [])
  const [hInput, setHInput] = useState<number>(new Date().getHours())
  const [byHours, setByHours] = useState<number[]>(d0.rrule?.byhour || [])
  const [mInput, setMInput] = useState<number>(0)
  const [byMinutes, setByMinutes] = useState<number[]>(d0.rrule?.byminute || [])
  const [alarm, setAlarm] = useState<number>(Number(d0.alarmMinutesBefore || 0))
  const [alarms, setAlarms] = useState<number[]>(d0.alarms || [])
  const [orgName, setOrgName] = useState(d0.organizer?.name || '')
  const [orgEmail, setOrgEmail] = useState(d0.organizer?.email || '')
  const [attendees, setAttendees] = useState<{ name?: string; email: string; role?: string }[]>(d0.attendees || [])
  const [copied, setCopied] = useState(false)

  const draft: IcsEvent = {
    title,
    description: description || undefined,
    location: location || undefined,
    start,
    end: end || undefined,
    allDay,
    timezone: timezone || undefined,
    rrule: repeat ? {
      freq,
      interval: interval > 1 ? interval : undefined,
      count: count > 0 ? count : undefined,
      until: until || undefined,
      byday: byDays.length ? byDays : undefined,
      bymonthday: byMonthDays.length ? byMonthDays : undefined,
      byhour: byHours.length ? byHours : undefined,
      byminute: byMinutes.length ? byMinutes : undefined,
    } : undefined,
    alarmMinutesBefore: alarm || undefined,
    alarms: alarms.length ? alarms : undefined,
    organizer: orgEmail ? { name: orgName || undefined, email: orgEmail } : undefined,
    attendees: attendees.length ? attendees : undefined,
  }
  const saveDraft = () => localStorage.setItem('ics-builder-draft', JSON.stringify(draft))
  const clearDraft = () => localStorage.removeItem('ics-builder-draft')

  const ics = useMemo(() => buildIcs(draft), [title, description, location, start, end, allDay, timezone, repeat, freq, interval, count, until, byDays, byMonthDays, byHours, byMinutes, alarm, alarms, orgName, orgEmail, attendees])
  const timeOk = start.length > 0 && (!end || end >= start)

  return (
    <section className="card">
      <div className="glow-line" />
      <div className="light-orb" />

      <div className="actions" style={{ justifyContent: 'space-between' }}>
        <strong>步骤 {step} / 4</strong>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Button onClick={saveDraft}>保存草稿</Button>
          <Button onClick={clearDraft}>清除草稿</Button>
        </div>
      </div>

      {step === 1 && (
        <div className="grid" style={{ marginTop: '1rem' }}>
          <label className="full">
            <Label>标题</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="必填" />
          </label>
          <label className="full">
            <Label>描述</Label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} />
          </label>
          <div className="actions">
            <Button disabled={title.trim().length === 0} onClick={() => setStep(2)}>下一步：时间</Button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="grid" style={{ marginTop: '1rem' }}>
          <label>
            <Label>开始时间</Label>
            <Input className={!timeOk ? 'error' : ''} type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} />
          </label>
          <label>
            <Label>结束时间</Label>
            <Input className={!timeOk ? 'error' : ''} type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} />
          </label>
          <label className="inline" style={{ display: 'flex', alignItems: 'center', gap: '.6rem' }}>
            <Switch checked={allDay} onCheckedChange={(v) => setAllDay(!!v)} />
            <Label>全天事件</Label>
          </label>
          {!allDay && (
            <label className="full">
              <Label>时区（可选）</Label>
              <Select value={timezone} onValueChange={(v) => setTimezone(v)}>
                <SelectTrigger className="w-full"><SelectValue placeholder={browserTZ()} /></SelectTrigger>
                <SelectContent>
                  {timezones().map((tz) => (<SelectItem key={tz} value={tz}>{tz}</SelectItem>))}
                </SelectContent>
              </Select>
            </label>
          )}
          {!timeOk && (
            <div className="full"><small className="error">开始时间必须早于或等于结束时间</small></div>
          )}
          <div className="actions">
            <Button onClick={() => setStep(1)}>上一步</Button>
            <Button disabled={!timeOk} onClick={() => setStep(3)}>下一步：其他</Button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="grid" style={{ marginTop: '1rem' }}>
          <label>
            <Label>地点</Label>
            <Input value={location} onChange={(e) => setLocation(e.target.value)} />
          </label>
          <div className="full">
            <Label>提醒（分钟，支持多个）</Label>
            <div className="actions" style={{ gap: '.5rem' }}>
              <Input type="number" min={0} value={alarm} onChange={(e) => setAlarm(Number(e.target.value) || 0)} style={{ width: '10rem' }} />
              <Button onClick={() => setAlarms((prev) => (alarm > 0 ? Array.from(new Set([...prev, Math.floor(alarm)])) : prev))}>添加</Button>
            </div>
            <div className="actions" style={{ flexWrap: 'wrap', gap: '.5rem', marginTop: '.5rem' }}>
              {alarms.map((m, i) => (
                <Button key={i} onClick={() => setAlarms((prev) => prev.filter((v) => v !== m))}>{m} 分钟 ×</Button>
              ))}
            </div>
          </div>
          <label className="inline" style={{ display: 'flex', alignItems: 'center', gap: '.6rem' }}>
            <Switch checked={repeat} onCheckedChange={(v) => setRepeat(!!v)} />
            <Label>重复事件</Label>
          </label>
          {repeat && (
            <div className="full" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '0.75rem' }}>
              <div>
                <Label>频率</Label>
                <Select value={freq} onValueChange={(v) => setFreq(v as any)}>
                  <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="DAILY">每天</SelectItem>
                    <SelectItem value="WEEKLY">每周</SelectItem>
                    <SelectItem value="MONTHLY">每月</SelectItem>
                    <SelectItem value="YEARLY">每年</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>间隔</Label>
                <Input type="number" min={1} value={interval} onChange={(e) => setInterval(Math.max(1, Number(e.target.value) || 1))} />
              </div>
              <div>
                <Label>重复次数（或填写下方“直至”）</Label>
                <Input type="number" min={0} value={count} onChange={(e) => setCount(Math.max(0, Number(e.target.value) || 0))} />
              </div>
              <div>
                <Label>直至（UTC）</Label>
                <Input type="datetime-local" value={until} onChange={(e) => setUntil(e.target.value)} />
              </div>
            </div>
          )}
          {repeat && freq === 'WEEKLY' && (
            <div className="full" style={{ marginTop: '.5rem' }}>
              <Label>按周几（可多选）</Label>
              <div className="actions" style={{ flexWrap: 'wrap', gap: '.5rem' }}>
                {weekdays().map((d) => (
                  <Button key={d.code} className={byDays.includes(d.code) ? 'chip chip--selected' : 'chip'} onClick={() => setByDays((prev) => (prev.includes(d.code) ? prev.filter((v) => v !== d.code) : [...prev, d.code]))}>{d.label}</Button>
                ))}
              </div>
            </div>
          )}
          {repeat && freq === 'MONTHLY' && (
            <div className="full" style={{ marginTop: '.5rem' }}>
              <Label>按月日（1-31，可多选）</Label>
              <div className="actions" style={{ gap: '.5rem' }}>
                <Input type="number" min={1} max={31} value={mdInput} onChange={(e) => setMdInput(Math.min(31, Math.max(1, Number(e.target.value) || 1)))} style={{ width: '8rem' }} />
                <Button onClick={() => setByMonthDays((prev) => (mdInput >= 1 && mdInput <= 31 && !prev.includes(mdInput) ? [...prev, Math.floor(mdInput)] : prev))}>添加</Button>
              </div>
              <div className="actions" style={{ flexWrap: 'wrap', gap: '.5rem', marginTop: '.5rem' }}>
                {byMonthDays.map((n, i) => (
                  <Button key={i} className='chip chip--selected' onClick={() => setByMonthDays((prev) => prev.filter((v) => v !== n))}>{n} 日 ×</Button>
                ))}
              </div>
            </div>
          )}
          {repeat && (
            <div className="full" style={{ marginTop: '.5rem' }}>
              <Label>按小时（0-23，可多选）</Label>
              <div className="actions" style={{ gap: '.5rem' }}>
                <Input type="number" min={0} max={23} value={hInput} onChange={(e) => setHInput(Math.min(23, Math.max(0, Number(e.target.value) || 0)))} style={{ width: '8rem' }} />
                <Button onClick={() => setByHours((prev) => (hInput >= 0 && hInput <= 23 && !prev.includes(hInput) ? [...prev, Math.floor(hInput)] : prev))}>添加</Button>
              </div>
              <div className="actions" style={{ flexWrap: 'wrap', gap: '.5rem', marginTop: '.5rem' }}>
                {byHours.map((n, i) => (<Button key={i} className='chip chip--selected' onClick={() => setByHours((prev) => prev.filter((v) => v !== n))}>{n} 时 ×</Button>))}
              </div>
            </div>
          )}
          {repeat && (
            <div className="full" style={{ marginTop: '.5rem' }}>
              <Label>按分钟（0-59，可多选）</Label>
              <div className="actions" style={{ gap: '.5rem' }}>
                <Input type="number" min={0} max={59} value={mInput} onChange={(e) => setMInput(Math.min(59, Math.max(0, Number(e.target.value) || 0)))} style={{ width: '8rem' }} />
                <Button onClick={() => setByMinutes((prev) => (mInput >= 0 && mInput <= 59 && !prev.includes(mInput) ? [...prev, Math.floor(mInput)] : prev))}>添加</Button>
              </div>
              <div className="actions" style={{ flexWrap: 'wrap', gap: '.5rem', marginTop: '.5rem' }}>
                {byMinutes.map((n, i) => (<Button key={i} className='chip chip--selected' onClick={() => setByMinutes((prev) => prev.filter((v) => v !== n))}>{n} 分钟 ×</Button>))}
              </div>
            </div>
          )}
          <label>
            <Label>组织者姓名</Label>
            <Input value={orgName} onChange={(e) => setOrgName(e.target.value)} />
          </label>
          <label>
            <Label>组织者邮箱</Label>
            <Input className={!!orgEmail && !isValidEmail(orgEmail) ? 'error' : ''} value={orgEmail} onChange={(e) => setOrgEmail(e.target.value)} placeholder="name@example.com" />
          </label>
          {!!orgEmail && !isValidEmail(orgEmail) && <div className="full"><small className="error">邮箱格式不正确</small></div>}
          <div className="full">
            <span className="muted">参与者</span>
            {attendees.map((a, idx) => (
              <div key={idx} className="actions" style={{ gap: '0.5rem', marginTop: '0.5rem' }}>
                <Input style={{ flex: 1 }} placeholder="姓名（可选）" value={a.name || ''} onChange={(e) => setAttendees((prev) => prev.map((v, i) => (i === idx ? { ...v, name: e.target.value || undefined } : v)))} />
                <Input className={!!a.email && !isValidEmail(a.email) ? 'error' : ''} style={{ flex: 1 }} placeholder="邮箱" value={a.email} onChange={(e) => setAttendees((prev) => prev.map((v, i) => (i === idx ? { ...v, email: e.target.value } : v)))} />
                {!!a.email && !isValidEmail(a.email) && <small className="error">无效邮箱</small>}
                <Select value={a.role || ''} onValueChange={(val) => setAttendees((prev) => prev.map((v, i) => (i === idx ? { ...v, role: val || undefined } : v)))} >
                  <SelectTrigger className="w-[11rem]"><SelectValue placeholder="选择角色" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">无</SelectItem>
                    <SelectItem value="REQ-PARTICIPANT">必需</SelectItem>
                    <SelectItem value="OPT-PARTICIPANT">可选</SelectItem>
                    <SelectItem value="NON-PARTICIPANT">旁听</SelectItem>
                    <SelectItem value="CHAIR">主持</SelectItem>
                  </SelectContent>
                </Select>
                <Button onClick={() => setAttendees((prev) => prev.filter((_, i) => i !== idx))}>删除</Button>
              </div>
            ))}
            <div className="actions" style={{ marginTop: '0.5rem' }}>
              <Button onClick={() => setAttendees((prev) => [...prev, { name: '', email: '', role: '' }])}>添加参与者</Button>
            </div>
          </div>
          <div className="actions">
            <Button onClick={() => setStep(2)}>上一步</Button>
            <Button onClick={() => setStep(4)}>下一步：预览与下载</Button>
          </div>
        </div>
      )}

      {step === 4 && (
        <div style={{ marginTop: '1rem' }}>
          <details open>
            <summary>预览 ICS 原文</summary>
            <div className="preview-actions">
              <Button onClick={() => copyIcs(ics, setCopied)}>{copied ? '已复制' : '复制到剪贴板'}</Button>
            </div>
            <pre className="preview">{ics}</pre>
          </details>
          <div className="actions" style={{ marginTop: '0.75rem' }}>
            <Button onClick={() => setStep(3)}>上一步</Button>
            <Button onClick={() => downloadIcs(makeFileName(title), ics)}>下载 .ics</Button>
          </div>
        </div>
      )}
    </section>
  )
}

function defaultStart() { const d = new Date(); d.setMinutes(0, 0, 0); d.setHours(d.getHours() + 1); return toLocalInput(d) }
function defaultEnd() { const d = new Date(); d.setMinutes(0, 0, 0); d.setHours(d.getHours() + 2); return toLocalInput(d) }
function toLocalInput(d: Date) { const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}` }
function browserTZ() { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' } catch { return 'UTC' } }
function timezones(): string[] { const common = ['UTC', 'Asia/Shanghai', 'Asia/Tokyo', 'Asia/Hong_Kong', 'Europe/London', 'Europe/Berlin', 'America/New_York', 'America/Los_Angeles', 'Australia/Sydney']; const tz = browserTZ(); return Array.from(new Set([tz, ...common])) }
function isValidEmail(email: string) { return /.+@.+\..+/.test(email) }
function makeFileName(name: string) { return (name.replace(/[^\w\-]+/g, '_') || 'event') + '.ics' }
function weekdays() { return [{ code: 'MO', label: '周一' }, { code: 'TU', label: '周二' }, { code: 'WE', label: '周三' }, { code: 'TH', label: '周四' }, { code: 'FR', label: '周五' }, { code: 'SA', label: '周六' }, { code: 'SU', label: '周日' }] }
function copyIcs(text: string, onDone: (v: boolean) => void) {
  try {
    navigator.clipboard?.writeText(text)
    onDone(true)
    setTimeout(() => onDone(false), 1500)
  } catch {
    onDone(false)
  }
}
/* eslint-disable @typescript-eslint/no-unused-vars */
