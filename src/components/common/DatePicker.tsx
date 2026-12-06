/* Lucian UX/UI Prompt #431 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#431 */
'use client'
// 날짜 · 월 입력 (lucian #431 날짜 선택). 브라우저 기본 date/month 달력 대신, 칸을 누르면 그 아래에 한 달짜리 달력이 뜬다.
// 날짜를 누르면 선택 동그라미가 스프링처럼 튀어 가고, 달을 넘기면 날짜판이 옆으로 밀린다. 오늘에는 점이 찍힌다.
// 원본과 다른 점: 기본은 '오늘까지'라 미래를 막는다(정비 기록처럼 미래가 필요하면 max 로 넓힌다) · 머리의 'YYYY년 M월'을 누르면 월판으로 바뀐다(월 입력은 처음부터 월판)
// · 방향키는 고를 날만 옮기고 클릭 · Enter 로 정한다 · 정하면 동그라미가 튀어 간 뒤 닫힌다.
// 브라우저 Popover(top layer)로 띄워 다이얼로그 안에서도 잘리지 않고, 바깥 클릭 · Esc 로 닫히며 포커스는 칸으로 돌아온다
import { type KeyboardEvent, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { clampValue, dateLabel, dateValue, daysInMonth, displayValue, monthCells, monthIndex, monthValue, pageValue, type PickerMode, stepValue, type ViewMonth, viewOf, WEEKDAY_SHORT } from '@/lib/calendar'

/** 고를 수 있는 가장 이른 날 (정비 · 계기판 기록) */
const EARLIEST = '2000-01-01'
/** 정한 뒤 동그라미가 튀어 가는 모습을 보고 닫히도록 */
const CLOSE_DELAY = 320
const CARD_WIDTH = 292
const GAP = 6
const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1)

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function DatePicker({ id, mode = 'date', value, today, max = today, onChange, autoFocus, placeholder = mode === 'date' ? '날짜 선택' : '월 선택', ...a11y }: {
  id: string
  'aria-invalid'?: boolean
  'aria-describedby'?: string
  mode?: PickerMode
  /** 'YYYY-MM-DD'(date) · 'YYYY-MM'(month), 비어 있을 수 있음 */
  value: string
  /** 오늘 'YYYY-MM-DD'. 점이 찍힌다 */
  today: string
  /** 고를 수 있는 마지막 날 'YYYY-MM-DD' (기본: 오늘) */
  max?: string
  onChange: (value: string) => void
  autoFocus?: boolean
  placeholder?: string
}) {
  const popId = useId()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const popRef = useRef<HTMLDivElement>(null)
  const gridRef = useRef<HTMLDivElement>(null)
  const selRef = useRef<HTMLElement>(null)
  /** 다음 측정에서 동그라미를 옮기지 않고 바로 놓을지 (달이 바뀌었거나 막 열렸을 때) */
  const jumpRef = useRef(true)
  /** 다음 측정 뒤 고를 칸에 포커스를 줄지 */
  const focusRef = useRef(false)
  const timer = useRef<number | undefined>(undefined)

  const thisMonth = today.slice(0, 7)
  const maxMonth = max.slice(0, 7)
  const [open, setOpen] = useState(false)
  const [level, setLevel] = useState<PickerMode>(mode)
  const [dayCur, setDayCur] = useState(today)
  const [monCur, setMonCur] = useState(thisMonth)
  const [view, setView] = useState<ViewMonth>(() => viewOf(today))
  const [slide, setSlide] = useState({ key: 0, dir: 0 })
  const [live, setLive] = useState('')

  const lo = level === 'date' ? EARLIEST : EARLIEST.slice(0, 7)
  const hi = level === 'date' ? max : maxMonth
  const target = level === 'date' ? dayCur : monCur

  /** 열 때: 지금 값(없으면 오늘)에서 시작 */
  function init() {
    const v = value || (mode === 'date' ? today : thisMonth)
    const m = clampValue(v.slice(0, 7), EARLIEST.slice(0, 7), maxMonth)
    if (mode === 'date') setDayCur(clampValue(v, EARLIEST, max))
    setMonCur(m)
    setView(viewOf(v))
    setLevel(mode)
    setSlide((s) => ({ key: s.key + 1, dir: 0 }))
    jumpRef.current = true
    focusRef.current = true
  }

  /** 칸 바로 아래(공간이 없으면 위)에 띄우고 화면 밖으로 나가지 않게 */
  function place() {
    const t = triggerRef.current
    const p = popRef.current
    if (!t || !p) return
    const r = t.getBoundingClientRect()
    const w = p.offsetWidth || CARD_WIDTH
    const h = p.offsetHeight
    const below = r.bottom + GAP
    const top = h && below + h > innerHeight - 8 && r.top - GAP - h >= 8 ? r.top - GAP - h : below
    p.style.top = `${top}px`
    p.style.left = `${Math.max(8, Math.min(r.left, innerWidth - w - 8))}px`
  }

  function goView(next: ViewMonth) {
    const dir = Math.sign(monthIndex(next) - monthIndex(view))
    if (!dir) return
    setView(next)
    setSlide((s) => ({ key: s.key + 1, dir: reduced() ? 0 : dir }))
    jumpRef.current = true
  }

  /** 화살표 버튼: 날짜판은 한 달, 월판은 한 해 (끝에서는 버튼이 꺼져 있다) */
  function shift(n: number) {
    goView(level === 'date' ? viewOf(stepValue('month', monthValue(view.y, view.m), n)) : { y: view.y + n, m: view.m })
  }

  function flash() {
    if (!reduced()) selRef.current?.animate([{ borderRadius: '999px', filter: 'brightness(1.15)' }, { borderRadius: '999px', filter: 'none' }], { duration: 400 })
  }

  function commit(v: string, label: string) {
    flash()
    setLive(label)
    onChange(v)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      const p = popRef.current
      if (p?.matches(':popover-open')) p.hidePopover()
      triggerRef.current?.focus()
    }, reduced() ? 0 : CLOSE_DELAY)
  }

  function pickDay(v: string) {
    setDayCur(v)
    setMonCur(v.slice(0, 7))
    commit(v, dateLabel(v))
  }

  function pickMonth(v: string) {
    setMonCur(v)
    const { y, m } = viewOf(v)
    if (mode === 'month') return commit(v, `${y}년 ${m}월`)
    // 날짜 입력의 월판: 그 달 날짜판으로 돌아가고, 고를 날은 같은 일(없으면 그 달 마지막 날)
    const d = Number(dayCur.slice(8))
    setDayCur(clampValue(dateValue(y, m, Math.min(d, daysInMonth(y, m))), EARLIEST, max))
    setLevel('date')
    setView({ y, m })
    setSlide((s) => ({ key: s.key + 1, dir: 0 }))
    jumpRef.current = true
    focusRef.current = true
  }

  function toggleLevel() {
    if (level === 'date') {
      setMonCur(monthValue(view.y, view.m))
      setLevel('month')
    } else setLevel('date')
    setSlide((s) => ({ key: s.key + 1, dir: 0 }))
    jumpRef.current = true
    focusRef.current = true
  }

  // 방향키로 하루 · 한 주씩(월판은 한 달 · 세 달), PageUp/PageDown 으로 한 달(월판은 한 해)씩 옮긴다
  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-v]')
    if (!b) return
    const cur = b.dataset.v!
    const steps: Record<string, number> = level === 'date' ? { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 } : { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 3, ArrowUp: -3 }
    let next: string
    if (e.key in steps) next = stepValue(level, cur, steps[e.key])
    else if (e.key === 'PageDown' || e.key === 'PageUp') next = pageValue(level, cur, e.key === 'PageDown' ? 1 : -1)
    else return
    e.preventDefault()
    e.stopPropagation()
    next = clampValue(next, lo, hi)
    if (level === 'date') {
      setDayCur(next)
      goView(viewOf(next))
    } else {
      setMonCur(next)
      if (viewOf(next).y !== view.y) goView({ y: viewOf(next).y, m: view.m })
    }
    focusRef.current = true
  }

  // 열리고 닫히는 것은 브라우저가 한다 (칸의 popovertarget · 바깥 클릭 · Esc)
  useEffect(() => {
    const p = popRef.current
    if (!p) return
    const onToggle = (e: Event) => {
      const isOpen = (e as ToggleEvent).newState === 'open'
      setOpen(isOpen)
      if (isOpen) place()
    }
    p.addEventListener('toggle', onToggle)
    return () => p.removeEventListener('toggle', onToggle)
  })

  // 열려 있는 동안 스크롤 · 창 크기가 바뀌면 자리를 다시 잡는다
  useEffect(() => {
    if (!open) return
    const onMove = () => place()
    window.addEventListener('resize', onMove)
    window.addEventListener('scroll', onMove, true)
    return () => {
      window.removeEventListener('resize', onMove)
      window.removeEventListener('scroll', onMove, true)
    }
  })

  useEffect(() => () => clearTimeout(timer.current), [])

  // 선택 동그라미는 한 장뿐이고, 고를 칸 자리로 스프링처럼 옮겨 간다 (닫혀 있으면 잴 수 없어 기다린다)
  useLayoutEffect(() => {
    const s = selRef.current
    const g = gridRef.current
    if (!s || !g || !popRef.current?.matches(':popover-open')) return
    const b = g.querySelector<HTMLButtonElement>(`[data-v="${target}"]`)
    const jump = jumpRef.current
    jumpRef.current = false
    s.classList.toggle('is-jump', jump)
    if (b) {
      s.style.setProperty('--sx', `${b.offsetLeft}px`)
      s.style.setProperty('--sy', `${b.offsetTop}px`)
      s.style.width = `${b.offsetWidth}px`
      s.style.height = `${b.offsetHeight}px`
    }
    s.style.setProperty('--ss', b ? '1' : '0')
    if (jump) {
      void s.offsetWidth
      s.classList.remove('is-jump')
    }
    if (focusRef.current) {
      focusRef.current = false
      ;(b ?? g.querySelector<HTMLButtonElement>('[tabindex="0"]'))?.focus({ preventScroll: true })
    }
  })

  const title = level === 'date' ? `${view.y}년 ${view.m}월` : `${view.y}년`
  const minView = viewOf(lo)
  const maxView = viewOf(hi)
  const atStart = level === 'date' ? monthIndex(view) <= monthIndex(minView) : view.y <= minView.y
  const atEnd = level === 'date' ? monthIndex(view) >= monthIndex(maxView) : view.y >= maxView.y
  const cells = level === 'date' ? monthCells(view.y, view.m) : MONTHS.map((m) => monthValue(view.y, m))
  const inRange = (v: string) => v >= lo && v <= hi
  // 고를 칸이 이 판에 없으면 첫 칸이 Tab 자리
  const tabbable = cells.includes(target) ? target : cells.find((v) => v && inRange(v))

  return (
    <span className="field__control">
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className="field__input date-field__trigger"
        aria-labelledby={`${id}-label ${id}`}
        aria-haspopup="dialog"
        popoverTarget={popId}
        autoFocus={autoFocus}
        onClick={() => { if (!popRef.current?.matches(':popover-open')) { init(); place() } }}
        {...a11y}
      >
        {value ? displayValue(mode, value) : <span className="date-field__placeholder">{placeholder}</span>}
      </button>
      <span className="icon icon--calendar field__unit" />
      <div ref={popRef} id={popId} popover="auto" className="u431" role="dialog" aria-label={mode === 'date' ? '날짜 선택' : '월 선택'}>
        <div className="u431-c">
          <div className="u431-hd">
            {mode === 'date' ? (
              <button type="button" className="u431-title" onClick={toggleLevel} aria-label={level === 'date' ? `${title}, 월 고르기` : `${title}, 날짜 고르기로 돌아가기`}>
                <b aria-live="polite">{title}</b>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d={level === 'date' ? 'm7 10 5 5 5-5' : 'm7 14 5-5 5 5'} /></svg>
              </button>
            ) : (
              <b aria-live="polite">{title}</b>
            )}
            <button type="button" className="u431-nav" aria-label={level === 'date' ? '이전 달' : '이전 해'} disabled={atStart} onClick={() => shift(-1)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 6-6 6 6 6" /></svg>
            </button>
            <button type="button" className="u431-nav" aria-label={level === 'date' ? '다음 달' : '다음 해'} disabled={atEnd} onClick={() => shift(1)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 6 6 6-6 6" /></svg>
            </button>
          </div>
          {level === 'date' && (
            <div className="u431-wk" aria-hidden="true">
              {WEEKDAY_SHORT.map((w) => <span key={w}>{w}</span>)}
            </div>
          )}
          <div className="u431-gw">
            <i ref={selRef} className="u431-sel" aria-hidden="true" />
            <div
              ref={gridRef}
              key={slide.key}
              className={`u431-g${level === 'month' ? ' is-mo' : ''}${slide.dir > 0 ? ' is-l' : slide.dir < 0 ? ' is-r' : ''}`}
              role="grid"
              aria-label={level === 'date' ? '날짜' : '월'}
              onKeyDown={onKeyDown}
            >
              {cells.map((v, i) => {
                if (!v) return <span key={`e${i}`} role="gridcell" />
                const isToday = level === 'date' ? v === today : v === thisMonth
                const label = level === 'date' ? dateLabel(v) : `${viewOf(v).y}년 ${viewOf(v).m}월`
                return (
                  <button
                    key={v}
                    type="button"
                    role="gridcell"
                    className={`u431-d${level === 'month' ? ' u431-mo' : ''}`}
                    data-v={v}
                    tabIndex={v === tabbable ? 0 : -1}
                    aria-selected={v === target}
                    aria-current={isToday ? 'date' : undefined}
                    aria-label={`${label}${isToday ? (level === 'date' ? ', 오늘' : ', 이번 달') : ''}`}
                    disabled={!inRange(v)}
                    onClick={() => (level === 'date' ? pickDay(v) : pickMonth(v))}
                  >
                    {level === 'date' ? Number(v.slice(8)) : `${viewOf(v).m}월`}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
        <p className="u431-live" role="status">{live}</p>
      </div>
    </span>
  )
}
