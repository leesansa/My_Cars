/* Lucian UX/UI Prompt #440 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#440 */
'use client'
// 알림함 빈 화면 (lucian #440). 빈 폴더 그림이 둥실 떠 있고, '안 읽음'이 비었으면(= 모두 확인함) 문서가 폴더에 떨어지며
// 제목이 '모든 알림을 확인했어요'로 바뀐다. 버튼은 다음에 갈 곳으로 이어 주는 링크라 원본의 + 대신 화살표
import Link from 'next/link'
import { useEffect, useState } from 'react'

const BURST = [['-60deg', 'var(--ux-warn)'], ['-25deg', 'var(--ux-mint)'], ['10deg', 'var(--ux-accent-2)'], ['45deg', 'var(--ux-warn)'], ['-95deg', 'var(--ux-accent)'], ['80deg', 'var(--ux-mint)']]

export function InboxEmpty({ filter }: { filter: 'all' | 'unread' }) {
  const allRead = filter === 'unread'
  const [done, setDone] = useState(false)
  // 화면이 뜬 뒤 한 박자 쉬고 문서를 떨어뜨린다 (처음부터 들어가 있으면 움직임이 안 보임)
  useEffect(() => {
    if (!allRead) return
    const t = setTimeout(() => setDone(true), 300)
    return () => clearTimeout(t)
  }, [allRead])

  return (
    <div className={`u440${done ? ' is-done' : ''}`}>
      <div className="u440-ill" aria-hidden="true">
        <svg className="u440-il" viewBox="0 0 160 120">
          <ellipse className="sh" cx="80" cy="116" rx="50" ry="5" />
          <path className="sp" d="M138 22l1.8 4.4 4.4 1.8-4.4 1.8-1.8 4.4-1.8-4.4-4.4-1.8 4.4-1.8z" />
          <path className="sp" d="M20 40l1.4 3.4 3.4 1.4-3.4 1.4-1.4 3.4-1.4-3.4-3.4-1.4 3.4-1.4z" />
          <path className="sp" d="M128 70l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z" />
          <g className="fol">
            <path className="bk" d="M28 34a8 8 0 0 1 8-8h22a6 6 0 0 1 4.6 2.2l4.6 5.8H124a8 8 0 0 1 8 8v58a8 8 0 0 1-8 8H36a8 8 0 0 1-8-8z" />
            <g className="doc"><rect className="p" x="50" y="24" width="60" height="58" rx="6" /><rect className="hd" x="57" y="31" width="20" height="5" rx="2.5" /><rect className="ln" x="57" y="42" width="44" height="3.5" rx="1.75" /><rect className="ln" x="57" y="50" width="36" height="3.5" rx="1.75" /></g>
            <path className="fr" d="M22 56a8 8 0 0 1 8-8h100a8 8 0 0 1 8 8.6l-4.4 44a8 8 0 0 1-8 7.4H34.4a8 8 0 0 1-8-7.4z" />
            <path className="fh" d="M30 48h100a8 8 0 0 1 8 8.6l-.3 3H22.1l-.1-3.6A8 8 0 0 1 30 48z" />
          </g>
        </svg>
        <span className="u440-burst">
          {BURST.map(([a, c], i) => <i key={i} style={{ '--a': a, '--c': c } as React.CSSProperties} />)}
        </span>
      </div>
      <h2 className="u440-h">
        <b aria-hidden={done}>{allRead ? '안 읽은 알림이 없어요' : '받은 알림이 없어요'}</b>
        <b aria-hidden={!done}>모든 알림을 확인했어요</b>
      </h2>
      <p className="u440-tx">
        {allRead ? '새 알림이 오면 여기에 먼저 보여 드릴게요.' : '교체 시기가 가까워지거나 계절 점검 시기가 되면 여기에서 알림을 볼 수 있어요.'}
      </p>
      <Link className="u440-go" href={allRead ? '/notifications' : '/settings#notifications'}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        <span>{allRead ? '전체 알림 보기' : '알림 설정 보기'}</span>
      </Link>
    </div>
  )
}
