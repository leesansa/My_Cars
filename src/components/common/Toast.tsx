/* Lucian UX/UI Prompt #435 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#435 */
'use client'
// 저장 결과 토스트: 아래에서 튀어 오르며 체크가 그려지고 시간 막대가 줄어든다. 최대 3개 겹쳐 쌓이고,
// 커서 · 초점이 들어오면 펼쳐지며 시간이 멈춘다. 옆으로 밀거나 × · Esc 로 닫는다.
// 원본의 '실행 취소'는 저장을 되돌리는 기능이 없어 뺐다. 토스트는 React 밖에서 직접 그린다(원본 모션 그대로)
import { useEffect, useRef } from 'react'

const EVENT = 'mycar:toast'

/** 어느 클라이언트 컴포넌트에서든 토스트 한 장 띄우기 (루트 레이아웃의 ToastRegion 이 받는다) */
export function showToast(text: string) {
  window.dispatchEvent(new CustomEvent<string>(EVENT, { detail: text }))
}

export function ToastRegion() {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => startToasts(ref.current!), [])
  return (
    <div className="u435">
      <section ref={ref} className="u435-rg" aria-label="알림" />
    </div>
  )
}

type Toast = { el: HTMLDivElement; tm?: ReturnType<typeof setTimeout>; t0: number; left: number; gone?: boolean; dx: number; v: number }

const CHECK = '<svg viewBox="0 0 24 24"><path d="m6 12.5 4 4 8-9"/></svg>'
const CROSS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>'

function startToasts(rg: HTMLElement) {
  const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const GAP = 8, LIFE = 4500, MAX = 3
  const toasts: Toast[] = []
  let open = false, paused = false
  let leaveT: ReturnType<typeof setTimeout> | undefined
  const live = () => toasts.filter((t) => !t.gone)
  const scale = () => rg.getBoundingClientRect().width / rg.offsetWidth || 1

  // 모든 토스트의 자리: 접히면 카드 더미처럼 뒤로 작아지고, 펼치면 위로 나란히 선다.
  // 원본은 높이 56 고정이지만 안내 문구가 두 문장이라 실제 높이로 쌓는다
  function layout() {
    const ts = live(), n = ts.length
    let up = 0
    for (let i = 0; i < n; i++) {
      const t = ts[n - 1 - i]
      const y = open ? -up : -i * 11, s = open ? 1 : 1 - i * 0.055
      up += t.el.offsetHeight + GAP
      t.el.style.setProperty('--y', y + 'px')
      t.el.style.setProperty('--s', s.toFixed(3))
      t.el.style.setProperty('--o', i < MAX ? '1' : '0')
      t.el.style.zIndex = String(20 - i)
      t.el.classList.toggle('is-back', !open && i > 0)
    }
    rg.style.height = (open && n > 1 ? up - GAP : (ts[n - 1]?.el.offsetHeight ?? 56) + 20) + 'px'
  }
  function timer(t: Toast) {
    clearTimeout(t.tm)
    t.t0 = Date.now()
    if (!paused) t.tm = setTimeout(() => dismiss(t), t.left)
  }
  function bar(t: Toast, ms: number) {
    const i = document.createElement('i')
    i.style.animationDuration = ms + 'ms'
    t.el.querySelector('.u435-pb')!.replaceChildren(i)
    t.left = ms
    timer(t)
  }
  function make(text: string) {
    const el = document.createElement('div')
    el.className = 'u435-t'
    el.setAttribute('role', 'status')
    el.innerHTML = `<span class="u435-ic" aria-hidden="true"><span class="ok">${CHECK}</span></span>` +
      `<span class="u435-tx"></span><button type="button" class="u435-x" aria-label="알림 닫기">${CROSS}</button><span class="u435-pb" aria-hidden="true"></span>`
    el.querySelector('.u435-tx')!.textContent = text
    const t: Toast = { el, t0: 0, left: LIFE, dx: 0, v: 0 }
    el.querySelector('.u435-x')!.addEventListener('click', () => dismiss(t))
    swipe(t)
    toasts.push(t)
    if (!rm) {
      el.classList.add('is-in')
      el.style.setProperty('--y', '84px'); el.style.setProperty('--s', '.9'); el.style.setProperty('--o', '0')
      el.style.transition = 'none'
      rg.appendChild(el)
      void el.offsetWidth
      el.style.transition = ''
    } else rg.appendChild(el)
    bar(t, LIFE)
    const ts = live()
    if (ts.length > MAX) dismiss(ts[0], 0, true)
    layout()
  }
  // 닫기: 옆으로 밀었으면 그 속도 그대로 날아가고, 아니면 살짝 가라앉으며 흐려진다
  function dismiss(t: Toast, dir = 0, quiet = false) {
    if (t.gone) return
    t.gone = true
    clearTimeout(t.tm)
    const el = t.el
    if (el.contains(document.activeElement)) {
      const other = live().pop()
      if (other) other.el.querySelector<HTMLElement>('.u435-x')!.focus({ preventScroll: true })
      else (document.activeElement as HTMLElement).blur()
    }
    el.style.pointerEvents = 'none'
    const done = () => { el.remove(); const i = toasts.indexOf(t); if (i >= 0) toasts.splice(i, 1) }
    layout()
    if (rm || !el.animate) { done(); return }
    const y = el.style.getPropertyValue('--y') || '0px', s = Number(el.style.getPropertyValue('--s') || '1')
    if (dir) {
      const v = Math.max(1.2, Math.abs(t.v)), dist = 380, dur = Math.max(160, Math.min(320, dist / v))
      el.classList.add('is-drag')
      el.animate([
        { transform: `translate3d(${t.dx}px,${y},0) scale(${s})`, opacity: 1 },
        { transform: `translate3d(${dir * dist}px,${y},0) scale(${s}) rotate(${dir * 6}deg)`, opacity: 0 },
      ], { duration: dur, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' }).onfinish = done
    } else {
      el.animate([
        { opacity: quiet ? 0 : 1 },
        { transform: `translate3d(0,calc(${y} + 14px),0) scale(${s * 0.94})`, opacity: 0 },
      ], { duration: 260, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' }).onfinish = done
    }
  }
  // 밀어서 닫기: 마지막 움직임의 속도를 재서, 충분히 빠르거나 멀리 밀었으면 날려 보낸다
  function swipe(t: Toast) {
    const el = t.el
    let on = false, x0 = 0, last: [number, number][] = []
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || (e.target as Element).closest('button') || t.gone) return
      on = true; x0 = e.clientX; t.dx = 0; t.v = 0; last = [[e.clientX, e.timeStamp]]
      el.classList.add('is-drag')
      try { el.setPointerCapture(e.pointerId) } catch { /* 무시 */ }
    })
    el.addEventListener('pointermove', (e) => {
      if (!on) return
      t.dx = (e.clientX - x0) / scale()
      last.push([e.clientX, e.timeStamp])
      if (last.length > 5) last.shift()
      el.style.setProperty('--x', t.dx.toFixed(1) + 'px')
      el.style.opacity = String(Math.max(0.35, 1 - Math.abs(t.dx) / 320))
    })
    const end = () => {
      if (!on) return
      on = false
      const a = last[0], b = last[last.length - 1]
      t.v = b && a && b[1] > a[1] ? (b[0] - a[0]) / scale() / (b[1] - a[1]) : 0
      el.style.opacity = ''
      if (Math.abs(t.dx) > 80 || Math.abs(t.v) > 0.6) { dismiss(t, (Math.abs(t.v) > 0.6 ? t.v : t.dx) > 0 ? 1 : -1); return }
      el.classList.remove('is-drag')
      el.style.setProperty('--x', '0px')
      t.dx = 0
    }
    el.addEventListener('pointerup', end)
    el.addEventListener('pointercancel', end)
  }
  // 커서를 올리거나 초점이 들어오면 펼치고 시간을 멈춘다
  function setOpen(v: boolean) {
    if (open === v) return
    open = v
    paused = v
    rg.classList.toggle('is-paused', v)
    for (const t of live()) {
      if (v) { clearTimeout(t.tm); t.left = Math.max(500, t.left - (Date.now() - t.t0)) } else timer(t)
    }
    layout()
  }

  const onEnter = () => { clearTimeout(leaveT); setOpen(true) }
  const onLeave = () => { clearTimeout(leaveT); leaveT = setTimeout(() => { if (!rg.contains(document.activeElement)) setOpen(false) }, 120) }
  const onFocusIn = () => setOpen(true)
  const onFocusOut = (e: FocusEvent) => { if (!rg.contains(e.relatedTarget as Node | null)) setOpen(false) }
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return
    const el = (e.target as Element).closest('.u435-t'), t = toasts.find((x) => x.el === el)
    if (t && !t.gone) { e.preventDefault(); e.stopPropagation(); dismiss(t) }
  }
  const onToast = (e: Event) => make((e as CustomEvent<string>).detail)
  rg.addEventListener('pointerenter', onEnter)
  rg.addEventListener('pointerleave', onLeave)
  rg.addEventListener('focusin', onFocusIn)
  rg.addEventListener('focusout', onFocusOut)
  rg.addEventListener('keydown', onKey)
  window.addEventListener(EVENT, onToast)

  return () => {
    window.removeEventListener(EVENT, onToast)
    rg.removeEventListener('pointerenter', onEnter)
    rg.removeEventListener('pointerleave', onLeave)
    rg.removeEventListener('focusin', onFocusIn)
    rg.removeEventListener('focusout', onFocusOut)
    rg.removeEventListener('keydown', onKey)
    clearTimeout(leaveT)
    for (const t of toasts) { clearTimeout(t.tm); t.el.remove() }
    toasts.length = 0
  }
}
