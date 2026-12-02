'use client'

// Lucian UX/UI Prompt #402 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#402
// 소셜 로그인 버튼 묶음: 하나를 누르면 그 버튼만 가운데로 모이며 스피너가 돌고, 나머지는 그 쪽으로 접혀 사라진다.
// 폼 제출(Server Action → 공급자 화면으로 이동)은 막지 않는다. 마크업은 서버(page)가 그리고, 여기서는 움직임만 맡는다.
import { useEffect, useRef } from 'react'

const WAIT_TEXT = '로그인 창을 여는 중이에요'

export function SocialLogin({ children }: { children: React.ReactNode }) {
  const stack = useRef<HTMLDivElement>(null)
  const live = useRef<HTMLParagraphElement>(null)

  function reset() {
    const el = stack.current
    if (!el) return
    el.classList.remove('is-picked')
    for (const form of Array.from(el.children) as HTMLElement[]) {
      if (form.tagName !== 'FORM') continue
      form.classList.remove('is-pick', 'is-gone')
      form.style.removeProperty('--y')
      form.style.removeProperty('--d')
      form.inert = false
    }
    if (live.current) live.current.textContent = ''
  }

  // 뒤로 가기로 되돌아오면(bfcache) 접힌 채로 남지 않게 되돌린다
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => { if (e.persisted) reset() }
    window.addEventListener('pageshow', onShow)
    return () => window.removeEventListener('pageshow', onShow)
  }, [])

  function onSubmit(e: React.FormEvent<HTMLDivElement>) {
    const el = stack.current
    if (!el) return
    if (el.classList.contains('is-picked')) return e.preventDefault() // 이미 진행 중이면 두 번째 제출을 막는다
    const forms = (Array.from(el.children) as HTMLElement[]).filter((c) => c.tagName === 'FORM')
    const picked = forms.indexOf(e.target as HTMLElement)
    if (picked < 0) return
    const rects = forms.map((f) => f.getBoundingClientRect())
    const mid = (rects[0].top + rects[rects.length - 1].bottom) / 2
    el.classList.add('is-picked')
    forms.forEach((f, k) => {
      const dy = mid - (rects[k].top + rects[k].height / 2)
      f.style.setProperty('--y', `${k === picked ? dy : dy * 0.55}px`)
      f.style.setProperty('--d', String(Math.abs(k - picked)))
      f.classList.toggle('is-pick', k === picked)
      f.classList.toggle('is-gone', k !== picked)
      f.inert = k !== picked
    })
    if (live.current) live.current.textContent = `${forms[picked].dataset.name ?? ''} ${WAIT_TEXT}`
  }

  return (
    <div className="login__providers" ref={stack} onSubmit={onSubmit}>
      {children}
      <p className="login__live" role="status" ref={live} />
    </div>
  )
}
