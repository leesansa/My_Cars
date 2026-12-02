'use client'
// 계절 점검 체크리스트 (설계 기능 자, Figma 9:245). 체크는 바로 바꿔 보여 주고 저장이 실패하면 되돌린다
import { useOptimistic, useState, useTransition } from 'react'
import type { ActionResult, SeasonalView } from '@/types'

export function SeasonalCard({ s, setCheck, demo = false }: { s: SeasonalView; setCheck: (id: string, checked: boolean) => Promise<ActionResult>; demo?: boolean }) {
  const [items, setOptimistic] = useOptimistic(s.items, (cur, { id, checked }: { id: string; checked: boolean }) =>
    cur.map((i) => (i.id === id ? { ...i, checked } : i)))
  const [, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const done = items.filter((i) => i.checked).length

  function toggle(id: string, checked: boolean) {
    startTransition(async () => {
      setOptimistic({ id, checked })
      const r = await setCheck(id, checked)
      // 실패하면 서버 값(s.items)으로 돌아간다 (useOptimistic 은 전환이 끝나면 원래 값을 다시 씀)
      setError(r.fieldErrors?._ ?? null)
    })
  }

  return (
    <section className="dashboard__card" aria-labelledby="season-title">
      <div className="dashboard__card-head">
        <span className="dashboard__card-icon"><span className={`icon icon--${s.title.startsWith('겨울') ? 'snowflake' : 'calendar'}`} /></span>
        <h2 className="dashboard__card-title" id="season-title">{s.title}</h2>
        <span className="dashboard__card-months">{s.months}</span>
      </div>
      <ul className="dashboard__checklist">
        {items.map((i) => (
          <li key={i.id}>
            <label className="dashboard__check">
              <input type="checkbox" checked={i.checked} disabled={demo} onChange={(e) => toggle(i.id, e.target.checked)} />
              {i.label}
            </label>
          </li>
        ))}
      </ul>
      {error && <p className="field__error" role="alert">{error}</p>}
      <p className="dashboard__card-lead">{demo && '예시 체크리스트 · '}{done}/{items.length} 완료</p>
    </section>
  )
}
