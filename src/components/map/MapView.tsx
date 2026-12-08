'use client'
// 주변 장소 지도 (Figma 19:90 정비소 · 19:659 충전소 · 19:1213 위치 없음 · 19:1761 로딩 · 19:1985 실패)
import { useState } from 'react'
import { showToast } from '@/components/common/Toast'
import { LOGIN_FOR_BOOKMARK, useBookmarks } from '@/hooks/useBookmarks'
import { useKakaoMap } from '@/hooks/useKakaoMap'
import { type Bookmark, isBookmarkCategory } from '@/lib/map/bookmarks'
import { formatPrice, OPINET_PRODUCTS, type OpinetProduct, RADII, type RadiusKm, type StationSort } from '@/lib/map/fuel'
import { mechanicalLabel } from '@/lib/map/parking'
import type { MapCategoryKey } from '@/lib/map/places'
import { WASH_KINDS, type WashKind, washPrices } from '@/lib/map/wash'
import type { ActionResult } from '@/types'

const SORTS: { key: StationSort; label: string }[] = [{ key: 'price', label: '최저가순' }, { key: 'distance', label: '거리순' }]

export function MapView({ categories, initial, prod, bookmarks, loggedIn, saveBookmark }: {
  categories: { key: MapCategoryKey; label: string; icon: string }[]
  initial: MapCategoryKey
  prod: OpinetProduct | null
  /** 내 북마크 (로그인하지 않았으면 빈 목록) */
  bookmarks: Bookmark[]
  loggedIn: boolean
  saveBookmark: (place: Omit<Bookmark, 'id'>, on: boolean) => Promise<ActionResult>
}) {
  const [category, setCategory] = useState(initial)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<StationSort>('price')
  const [radius, setRadius] = useState<RadiusKm>(5)
  const [washKind, setWashKind] = useState<WashKind>('auto')
  const [noMech, setNoMech] = useState(false)
  const [onlyBookmarks, setOnlyBookmarks] = useState(false)
  const bm = useBookmarks(bookmarks, loggedIn, saveBookmark)
  const bookmarkable = isBookmarkCategory(category) ? category : null
  const pinned = onlyBookmarks && bookmarkable ? bm.list : null
  const { boxRef, ...m } = useKakaoMap(category, prod, sort, radius, washKind, noMech, pinned)
  const label = categories.find((c) => c.key === category)?.label ?? ''
  const listState = m.sdk === 'failed' ? 'error' : m.sdk === 'loading' || !m.center ? 'loading' : m.list
  // 정렬 · 반경 버튼: 기름값이 왔거나 오는 중일 때 (반경을 바꿔 다시 불러오는 동안 버튼이 사라지지 않게). 북마크만 볼 때는 숨김
  const pricing = !pinned && ((category === 'gas' && !!prod) || category === 'wash') && (m.priced || listState === 'loading')
  const title = pinned ? `북마크한 ${label}` : `주변 ${label}`

  return (
    <>
      <section className="map__search" aria-label="검색 위치와 장소 종류">
        <form className="map__search-row" role="search" onSubmit={(e) => { e.preventDefault(); m.searchArea(query) }}>
          <label className="map__search-field">
            <span className="icon icon--pin" aria-hidden="true" />
            <span className="sr-only">주소 또는 지역 검색</span>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={m.center?.label && !m.center.mine ? m.center.label : '주소나 지역을 입력하세요'} />
          </label>
          <button type="submit" className="map__search-button" disabled={m.sdk !== 'ready'}>검색</button>
          <button type="button" className="map__locate" onClick={m.locate}><span className="icon icon--pin" />내 위치</button>
        </form>
        {m.searchError && <p className="field__error" role="alert">{m.searchError}</p>}
        {m.locDenied && (
          <p className="map__notice"><span className="icon icon--info" />{m.center?.mine === false && m.center.label !== '서울시청'
            ? `${m.center.label} 기준으로 표시하고 있어요.`
            : '서울시청을 기준으로 표시하고 있어요. 주소나 지역을 입력해 검색 위치를 바꿀 수 있어요.'}</p>
        )}
        <div className="map__tabs" role="tablist" aria-label="장소 종류">
          {categories.map((c) => (
            <button key={c.key} type="button" role="tab" aria-selected={c.key === category}
              className={`map__tab${c.key === category ? ' is-on' : ''}`} onClick={() => setCategory(c.key)}>
              <span className={`icon icon--${c.icon}`} />{c.label}
            </button>
          ))}
        </div>
      </section>

      <div className="map__body">
        <section className="map__canvas" aria-label="주변 장소 지도">
          <div ref={boxRef} className="map__box" />
          {m.center && m.sdk === 'ready' && <span className="map__where">{m.center.mine ? '내 위치' : `검색 위치 · ${m.center.label}`}</span>}
          {m.sdk === 'ready' && m.moved && (
            <button type="button" className="map__search-here" onClick={m.searchHere}>
              <span className="icon icon--refresh" aria-hidden="true" />이 지역에서 다시 검색
            </button>
          )}
          {m.sdk === 'ready' && (
            <div className="map__controls">
              <button type="button" aria-label="확대" onClick={() => m.zoom(-1)}>+</button>
              <button type="button" aria-label="축소" onClick={() => m.zoom(1)}>−</button>
              <button type="button" aria-label="내 위치로 이동" onClick={m.locate}><span className="icon icon--pin" /></button>
            </div>
          )}
          {m.sdk === 'loading' && <div className="map__overlay"><p className="map__overlay-text">지도를 불러오는 중이에요.</p></div>}
          {m.sdk === 'failed' && (
            <div className="map__overlay">
              <div className="map__fail">
                <span className="map__fail-icon"><span className="icon icon--warning" /></span>
                <h2 className="map__fail-title">지도를 불러올 수 없어요</h2>
                <p className="map__fail-text">잠시 후 다시 시도해 주세요.</p>
                <button type="button" className="button button--primary map__retry" onClick={m.retry}>다시 시도</button>
              </div>
            </div>
          )}
        </section>

        <section className="map__list" aria-labelledby="places-title" aria-busy={listState === 'loading'}>
          <div className="map__list-head">
            <h2 className="map__list-title" id="places-title">{listState === 'ok' ? `${title} ${m.places.length}곳` : title}</h2>
            {pricing ? (
              <div className="map__sort" role="group" aria-label={`${category === 'wash' ? '세차 요금' : prod ? `${OPINET_PRODUCTS[prod]} 가격` : ''} 정렬`}>
                {SORTS.map((s) => (
                  <button key={s.key} type="button" className={`map__sort-button${s.key === sort ? ' is-on' : ''}`} aria-pressed={s.key === sort} onClick={() => setSort(s.key)}>{s.label}</button>
                ))}
              </div>
            ) : <span className="map__list-sort">가까운 거리순</span>}
          </div>
          {bookmarkable && (
            <div className="map__sort" role="group" aria-label="북마크 보기">
              <button type="button" className={`map__sort-button${pinned ? ' is-on' : ''}`} aria-pressed={!!pinned}
                onClick={() => (loggedIn ? setOnlyBookmarks((v) => !v) : showToast(LOGIN_FOR_BOOKMARK))}>
                <span aria-hidden="true">{pinned ? '★' : '☆'} </span>북마크만 보기
              </button>
            </div>
          )}
          {pricing && sort === 'price' && category === 'wash' && (
            <div className="map__sort" role="group" aria-label="요금을 비교할 세차 종류">
              {(Object.keys(WASH_KINDS) as WashKind[]).map((k) => (
                <button key={k} type="button" className={`map__sort-button${k === washKind ? ' is-on' : ''}`} aria-pressed={k === washKind} onClick={() => setWashKind(k)}>{WASH_KINDS[k]}</button>
              ))}
            </div>
          )}
          {pricing && sort === 'price' && category === 'gas' && (
            <div className="map__sort" role="group" aria-label="최저가를 찾을 반경">
              {RADII.map((r) => (
                <button key={r} type="button" className={`map__sort-button${r === radius ? ' is-on' : ''}`} aria-pressed={r === radius} onClick={() => setRadius(r)}>{r}km 이내</button>
              ))}
            </div>
          )}
          {m.mechKnown && listState === 'ok' && (
            <div className="map__sort" role="group" aria-label="주차 방식">
              <button type="button" className={`map__sort-button${noMech ? ' is-on' : ''}`} aria-pressed={noMech} onClick={() => setNoMech((v) => !v)}>기계식 빼고 보기</button>
            </div>
          )}
          {m.mechKnown && listState === 'ok' && <p className="map__list-note">기계식 표시는 한국교통안전공단 2021년 9월 자료 기준이에요. 표시가 없어도 기계식일 수 있어요.</p>}
          {m.mechKnown && listState === 'ok' && !m.places.length && <p className="map__list-msg">가까운 주차장이 모두 기계식이에요. 「기계식 빼고 보기」를 끄면 모두 보여요.</p>}
          {listState === 'ok' && m.priced && category === 'wash' && <p className="map__list-note">요금은 세차맵(washmap.app)에서 모은 정보라 오래됐을 수 있어요. 최저가순은 {WASH_KINDS[washKind]} 요금이 있는 곳을 먼저, 나머지는 가까운 순으로 보여요.</p>}
          {listState === 'ok' && m.priced && category === 'gas' && prod && <p className="map__list-note">{OPINET_PRODUCTS[prod]} 1L 가격 · 오피넷 기준이며 실제와 다를 수 있어요.</p>}
          {listState === 'loading' && <p className="map__list-msg" role="status">주변 장소를 불러오는 중이에요.</p>}
          {listState === 'empty' && pinned && <p className="map__list-msg">북마크한 {label}이(가) 없어요. 목록에서 ☆을 눌러 추가해 보세요.</p>}
          {listState === 'empty' && !pinned && <p className="map__list-msg">반경 {m.priced && category === 'gas' ? radius : 5}km 안에 {label}이(가) 없어요. 다른 지역을 검색해 보세요.</p>}
          {listState === 'error' && <p className="map__list-msg">주변 장소를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p>}
          {listState === 'ok' && (
            <ol className="map__places">
              {m.places.map((p, i) => (
                <li key={p.id} className={`map__place${p.id === m.selected ? ' is-on' : ''}`}>
                  <button type="button" className="map__place-main" onClick={() => m.select(p)} aria-pressed={p.id === m.selected}>
                    <span className="map__num">{i + 1}</span>
                    <span className="map__place-name">{p.name}</span>
                    <span className="map__place-dist">{p.distance}</span>
                  </button>
                  {bookmarkable && (
                    <button type="button" className={`map__bookmark${bm.isOn(bookmarkable, p.id) ? ' is-on' : ''}`} aria-pressed={bm.isOn(bookmarkable, p.id)}
                      aria-label={`${p.name} 북마크`} onClick={() => bm.toggle(bookmarkable, p)}>
                      <span aria-hidden="true">{bm.isOn(bookmarkable, p.id) ? '★' : '☆'}</span>
                    </button>
                  )}
                  {'prices' in p && (
                    <p className="map__place-price">
                      {sort === 'price' && p.prices[washKind] != null
                        ? <><strong>{formatPrice(p.prices[washKind])}</strong><span className="map__place-brand">{WASH_KINDS[washKind]}</span></>
                        : <span className="map__place-brand">{washPrices(p.prices) || '요금 정보 없음'}</span>}
                    </p>
                  )}
                  {'mechanical' in p && p.mechanical && <p className="map__place-mech">{mechanicalLabel(p.mechanical)}</p>}
                  {'price' in p && <p className="map__place-price"><strong>{formatPrice(p.price)}</strong>{p.brand && <span className="map__place-brand">{p.brand}</span>}</p>}
                  {p.address && <p className="map__place-addr"><span className="icon icon--pin" />{p.address}</p>}
                  <div className="map__place-foot">
                    {p.phone ? <a className="map__place-phone" href={`tel:${p.phone}`}>{p.phone}</a> : <span />}
                    <a className="map__place-link" href={p.url} target="_blank" rel="noopener noreferrer">카카오맵에서 보기<span className="icon icon--chevron-right" /></a>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </>
  )
}
