'use client'
// 데스크톱 상단 내비. 선택 표시(파란 상자)가 메뉴를 바꿀 때 이전 자리에서 새 자리로 미끄러져 간다.
// 누르는 순간 바로 출발하고, 새 화면이 그려지면 sessionStorage 에 남긴 이전 자리에서 이어서 움직인다
import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { NAV_ITEMS, type NavKey } from '@/lib/navigation'

const KEY = 'header-nav-pill'

/** 상자를 링크 자리로. animate 가 아니면 전환 없이 바로 놓는다 */
function place(p: HTMLElement | null, el: HTMLElement | null, animate: boolean) {
  if (!p) return
  if (!el) { p.style.opacity = '0'; return }
  p.style.transition = animate ? '' : 'none'
  p.style.setProperty('--x', `${el.offsetLeft}px`)
  p.style.setProperty('--w', `${el.offsetWidth}px`)
  p.style.opacity = '1'
  if (!animate) { void p.offsetWidth; p.style.transition = '' }
}

export function HeaderNav({ active }: { active?: NavKey | 'notifications' }) {
  const nav = useRef<HTMLElement>(null)
  const pill = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const n = nav.current!, p = pill.current
    const current = () => n.querySelector<HTMLElement>('[aria-current="page"]')
    const prev = sessionStorage.getItem(KEY)
    const from = prev ? n.querySelector<HTMLElement>(`[data-key="${prev}"]`) : null
    place(p, from ?? current(), false)
    n.classList.add('is-ready')
    place(p, current(), true)
    sessionStorage.setItem(KEY, active ?? '')
    // 글꼴이 늦게 와서 글자 폭이 바뀌거나 창 크기가 바뀌면 자리만 다시 맞춘다 (관찰 시작 때 한 번 오는 호출은 미끄러짐을 끊으니 건너뜀)
    let first = true
    const ro = new ResizeObserver(() => { if (first) first = false; else place(p, current(), false) })
    ro.observe(n)
    return () => ro.disconnect()
  }, [active])

  return (
    <nav ref={nav} className="app-header__nav" aria-label="주요 메뉴">
      <span ref={pill} className="app-header__pill" aria-hidden="true" />
      {NAV_ITEMS.map((item) => (
        <Link
          key={item.key}
          data-key={item.key}
          className={`app-header__link${item.key === active ? ' is-on' : ''}`}
          href={item.href}
          aria-current={item.key === active ? 'page' : undefined}
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return // 새 탭으로 열면 이 화면은 그대로
            place(pill.current, e.currentTarget, true)
            sessionStorage.setItem(KEY, item.key)
          }}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  )
}
