// 알림 목록 (Figma 16:90 · 16:499 · 16:759). 알림 한 줄은 버튼: 누르면 읽음 처리 후 해당 화면으로
import type { Inbox } from '@/types'

const ICON = { over: 'warning', soon: 'clock', season: 'snowflake', test: 'bell' } as const

export function InboxList({ inbox, filter, open }: { inbox: Inbox; filter: 'all' | 'unread'; open: (id: string) => Promise<void> }) {
  if (!inbox.groups.length) {
    return (
      <div className="inbox__empty">
        <span className="inbox__empty-icon"><span className="icon icon--bell" /></span>
        <h2 className="inbox__empty-title">{filter === 'unread' ? '안 읽은 알림이 없어요' : '받은 알림이 없어요'}</h2>
        <p className="inbox__empty-text">
          {filter === 'unread' ? '모든 알림을 확인했어요.' : '교체 시기가 가까워지거나 계절 점검 시기가 되면 여기에서 알림을 볼 수 있어요.'}
        </p>
      </div>
    )
  }
  return (
    <div className="inbox__groups">
      {inbox.groups.map((g) => (
        <section key={g.date} className="inbox__group" aria-label={g.date}>
          <h2 className="inbox__date">{g.date}</h2>
          <ul className="inbox__list">
            {g.items.map((i) => (
              <li key={i.id}>
                <form action={open.bind(null, i.id)}>
                  <button type="submit" className={`inbox__item is-${i.kind}${i.read ? '' : ' is-unread'}`}
                    aria-label={`${i.badge} · ${i.title} · ${i.read ? '읽음' : '안 읽음'} · ${i.linkLabel}`}>
                    <span className="inbox__icon"><span className={`icon icon--${ICON[i.kind]}`} /></span>
                    <span className="inbox__text">
                      <span className="inbox__meta">
                        <span className="inbox__badge">{i.badge}</span>
                        <span>{i.time}</span>
                        {!i.read && <span className="inbox__unread">안 읽음</span>}
                      </span>
                      <span className="inbox__title">{i.title}</span>
                      <span className="inbox__body">{i.body}</span>
                    </span>
                    <span className="inbox__link">{i.linkLabel}<span className="icon icon--chevron-right" /></span>
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
