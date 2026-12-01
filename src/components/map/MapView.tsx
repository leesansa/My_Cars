'use client'
// 주변 장소 지도 (Figma 19:90 정비소 · 19:659 충전소 · 19:1213 위치 없음 · 19:1761 로딩 · 19:1985 실패)
import { useState } from 'react'
import { useKakaoMap } from '@/hooks/useKakaoMap'
import type { MapCategoryKey } from '@/lib/map/places'

export function MapView({ categories, initial }: {
  categories: { key: MapCategoryKey; label: string; icon: string }[]
  initial: MapCategoryKey
}) {
  const [category, setCategory] = useState(initial)
  const [query, setQuery] = useState('')
  const { boxRef, ...m } = useKakaoMap(category)
  const label = categories.find((c) => c.key === category)?.label ?? ''
  const listState = m.sdk === 'failed' ? 'error' : m.sdk === 'loading' || !m.center ? 'loading' : m.list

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
            <h2 className="map__list-title" id="places-title">{listState === 'ok' ? `주변 ${label} ${m.places.length}곳` : `주변 ${label}`}</h2>
            <span className="map__list-sort">가까운 거리순</span>
          </div>
          {listState === 'loading' && <p className="map__list-msg" role="status">주변 장소를 불러오는 중이에요.</p>}
          {listState === 'empty' && <p className="map__list-msg">반경 5km 안에 {label}이(가) 없어요. 다른 지역을 검색해 보세요.</p>}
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
                  <p className="map__place-addr"><span className="icon icon--pin" />{p.address}</p>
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
