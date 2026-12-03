'use client'
// 데스크톱 상단 내비. 선택 표시(파란 상자)가 메뉴를 바꿀 때 이전 자리에서 새 자리로 미끄러져 간다.
// 누르는 순간 바로 출발하고, 새 화면이 그려지면 sessionStorage 에 남긴 이전 자리에서 이어서 움직인다
import Link from 'next/link'
import { useLayoutEffect, useRef } from 'react'
import { NAV_ITEMS, type NavKey } from '@/lib/navigation'

const KEY = 'header-nav-pill'

type Pos = { x: number; w: number }
const at = (el: HTMLElement | null): Pos | null => (el ? { x: el.offsetLeft, w: el.offsetWidth } : null)

// 화면이 바뀌는 순간 상자가 실제로 있던 자리(미끄러지는 도중이면 그 중간). 새 헤더는 여기서 이어서 출발한다.
// 운영처럼 새 화면이 빨리 오면 미끄러지는 도중에 헤더가 새로 그려져, 링크 자리에서 다시 출발하면 남은 거리를 건너뛰기 때문
let flying: { pos: Pos; t: number } | null = null

/** 상자를 그 자리로. animate 가 아니면 전환 없이 바로 놓는다 */
function place(p: HTMLElement | null, pos: Pos | null, animate: boolean) {
  if (!p) return
  if (!pos) { p.style.opacity = '0'; return }
  p.style.transition = animate ? '' : 'none'
  p.style.setProperty('--x', `${pos.x}px`)
  p.style.setProperty('--w', `${pos.w}px`)
  p.style.opacity = '1'
  if (!animate) { void p.offsetWidth; p.style.transition = '' }
}

export function HeaderNav({ active }: { active?: NavKey | 'notifications' }) {
  const nav = useRef<HTMLElement>(null)
  const pill = useRef<HTMLSpanElement>(null)

  // 헤더가 사라지거나 선택이 바뀌기 직전(화면에서 떼어지기 전)에 상자의 실제 자리를 남긴다
  useLayoutEffect(() => {
    const n = nav.current!, p = pill.current!
    return () => {
      if (getComputedStyle(p).opacity === '0') return
      const pr = p.getBoundingClientRect(), nr = n.getBoundingClientRect()
      if (pr.width) flying = { pos: { x: pr.left - nr.left, w: pr.width }, t: Date.now() }
    }
  }, [active])

  // 첫 그리기 전에 자리를 잡는다 (늦으면 링크 자체 배경이 새 자리에 한 프레임 먼저 보임)
  useLayoutEffect(() => {
    const n = nav.current!, p = pill.current
    const current = () => n.querySelector<HTMLElement>('[aria-current="page"]')
    const prev = sessionStorage.getItem(KEY)
    // 방금(1초 안) 떠난 자리가 있으면 거기서, 없으면 이전 화면의 선택 메뉴 자리에서 출발
    const from = flying && Date.now() - flying.t < 1000 ? flying.pos : at(prev ? n.querySelector<HTMLElement>(`[data-key="${prev}"]`) : null)
    flying = null
    place(p, from ?? at(current()), false)
    n.classList.add('is-ready')
    place(p, at(current()), true)
    sessionStorage.setItem(KEY, active ?? '')
    // 글꼴이 늦게 와서 글자 폭이 바뀌거나 창 크기가 바뀌면 자리만 다시 맞춘다 (관찰 시작 때 한 번 오는 호출은 미끄러짐을 끊으니 건너뜀)
    let first = true
    const ro = new ResizeObserver(() => { if (first) first = false; else place(p, at(current()), false) })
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
            place(pill.current, at(e.currentTarget), true)
            sessionStorage.setItem(KEY, item.key)
          }}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  )
}
