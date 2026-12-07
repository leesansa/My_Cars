// 설정 화면의 절 (Figma 18:90): 설정 메뉴 · 내 차 · 지도 북마크(Figma 없음: 기본 화면) · 계정(로그아웃 · 개인정보 안내 · 탈퇴). 알림 절은 NotificationSections
import Link from 'next/link'
import { DeleteAccountButton } from './DeleteAccountButton'
import { BOOKMARK_CATEGORIES, type Bookmark, categoryLabel } from '@/lib/map/bookmarks'
import type { ActionResult, SettingsView } from '@/types'

export function SettingsNav() {
  return (
    <nav className="settings__nav" aria-label="설정 메뉴">
      <a className="settings__nav-link" href="#car"><span className="icon icon--car" />내 차</a>
      <a className="settings__nav-link" href="#notifications"><span className="icon icon--bell" />알림</a>
      <a className="settings__nav-link" href="#bookmarks"><span className="icon icon--pin" />북마크</a>
      <a className="settings__nav-link" href="#account"><span className="icon icon--user" />계정</a>
    </nav>
  )
}

export function CarSection({ s }: { s: SettingsView }) {
  return (
    <section className="settings__section" id="car" aria-labelledby="car-title">
      <div className="settings__section-head">
        <span className="settings__section-icon"><span className="icon icon--car" /></span>
        <h2 className="settings__heading" id="car-title">내 차</h2>
        <Link className="settings__button" href="/settings/vehicle"><span className="icon icon--pencil" />차량·주행 습관 수정</Link>
      </div>
      <dl className="settings__facts">
        <div><dt>차량 정보</dt><dd>{s.vehicleInfo}</dd></div>
        <div><dt>일 평균 주행거리</dt><dd>{s.dailyKm}</dd></div>
      </dl>
    </section>
  )
}

/** 지도에서 모은 북마크를 종류별로 모아 보고 지운다 (지우기는 폼 action 이라 스크립트 없이도 동작) */
export function BookmarkSection({ bookmarks, remove }: { bookmarks: Bookmark[]; remove: (category: string, placeId: string) => Promise<void> }) {
  const groups = BOOKMARK_CATEGORIES.map((c) => ({ c, list: bookmarks.filter((b) => b.category === c) })).filter((g) => g.list.length)
  return (
    <section className="settings__section" id="bookmarks" aria-labelledby="bookmarks-title">
      <div className="settings__section-head">
        <span className="settings__section-icon"><span className="icon icon--pin" /></span>
        <h2 className="settings__heading" id="bookmarks-title">지도 북마크</h2>
        <span className="settings__count">{bookmarks.length}곳</span>
      </div>
      {groups.length ? groups.map(({ c, list }) => (
        <div key={c} className="settings__bookmark-group">
          <h3 className="settings__bookmark-kind">{categoryLabel(c)} <span className="settings__row-sub">{list.length}곳</span></h3>
          <ul className="settings__bookmarks">
            {list.map((b) => (
              <li key={b.id} className="settings__bookmark">
                <div className="settings__bookmark-text">
                  <a className="settings__row-title settings__bookmark-name" href={b.url} target="_blank" rel="noopener noreferrer">{b.name}<span className="sr-only"> (카카오맵, 새 창)</span></a>
                  {b.address && <p className="settings__row-sub">{b.address}</p>}
                </div>
                <form action={remove.bind(null, b.category, b.placeId)}>
                  <button type="submit" className="settings__button" aria-label={`${b.name} 북마크 삭제`}>삭제</button>
                </form>
              </li>
            ))}
          </ul>
        </div>
      )) : (
        <p className="settings__empty">북마크한 장소가 없어요. <Link href="/map">지도</Link>의 장소 목록에서 ☆을 눌러 추가해 보세요.</p>
      )}
    </section>
  )
}

export function AccountSection({ s, logout, deleteAccount }: { s: SettingsView; logout: () => Promise<void>; deleteAccount: () => Promise<ActionResult> }) {
  return (
    <section className="settings__section" id="account" aria-labelledby="account-title">
      <div className="settings__section-head">
        <span className="settings__section-icon"><span className="icon icon--user" /></span>
        <h2 className="settings__heading" id="account-title">계정</h2>
      </div>
      <form className="settings__row" action={logout}>
        <div>
          <h3 className="settings__row-title">로그인 계정</h3>
          <p className="settings__row-sub">{s.loginProvider}</p>
        </div>
        <button className="settings__button" type="submit">로그아웃</button>
      </form>
      <div className="settings__row">
        <h3 className="settings__row-title">개인정보 처리 안내</h3>
        <Link className="settings__button" href="/privacy">내용 보기</Link>
      </div>
      <div className="settings__row is-danger">
        <div>
          <h3 className="settings__row-title">회원 탈퇴</h3>
          <p className="settings__row-sub">계정과 차량·정비 기록을 삭제합니다.</p>
        </div>
        <DeleteAccountButton onSubmit={deleteAccount} />
      </div>
    </section>
  )
}
