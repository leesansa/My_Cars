'use client'
// 기록 타임라인 (Figma 13:164). 정비 기록에는 수정 · 삭제(창), 실측에는 없음
import { useState } from 'react'
import { showToast } from '@/components/common/Toast'
import type { IsoDate } from '@/lib/domain/types'
import type { ActionResult, Timeline as TimelineData, TimelineEntry, RecordValue } from '@/types'
import { DeleteRecordDialog } from './DeleteRecordDialog'
import { RecordDialog } from './RecordDialog'

export function Timeline({ data, today, update, remove }: {
  data: TimelineData
  today: IsoDate
  update: (recordId: string, values: RecordValue) => Promise<ActionResult>
  remove: (recordId: string) => Promise<ActionResult>
}) {
  const [editing, setEditing] = useState<TimelineEntry | null>(null)
  const [deleting, setDeleting] = useState<TimelineEntry | null>(null)

  return (
    <>
      {data.groups.length === 0 ? (
        <p className="records__empty">아직 기록이 없어요.</p>
      ) : (
        data.groups.map((g) => (
          <section key={g.month} className="records__month" aria-label={g.month}>
            <h3 className="records__month-title">{g.month}</h3>
            <ol className="records__list">
              {g.entries.map((e) => (
                <li key={e.id} className={`records__entry is-${e.kind}`}>
                  <span className="records__day">{e.day}</span>
                  <span className="records__dot" aria-hidden="true"><span className={`icon icon--${e.kind === 'maintenance' ? 'wrench' : 'gauge'}`} /></span>
                  <div className="records__card">
                    <div className="records__main">
                      <h4 className="records__title">{e.title}</h4>
                      <p className="records__chips">
                        <span className="records__kind">{e.kind === 'maintenance' ? '정비' : '계기판 실측'}</span>
                        {e.badge && <span className={`records__badge${e.badge === '계기판 실측 연동' ? ' is-linked' : ''}`}>{e.badge}</span>}
                      </p>
                      {e.oilInfo && <p className="records__oil">{e.oilInfo}</p>}
                    </div>
                    <p className="records__values">
                      <b>{e.km}</b>
                      {e.cost && <span>{e.cost}</span>}
                    </p>
                    {e.record && (
                      <span className="records__actions">
                        <button type="button" onClick={() => setEditing(e)} aria-label={`${e.day} ${e.title} 기록 수정`}>수정</button>
                        <button type="button" className="is-danger" onClick={() => setDeleting(e)} aria-label={`${e.day} ${e.title} 기록 삭제`}>삭제</button>
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        ))
      )}
      <p className="records__footnote">실측이 연동된 정비 기록은 한 번만 표시되며, ‘계기판 실측’에서도 확인할 수 있어요.</p>

      {editing?.record && (
        <RecordDialog key={editing.id} open onClose={() => setEditing(null)} mode="edit" itemName={editing.title.replace(/ 교체$/, '')} oil={editing.oil}
          readings={data.readings} today={today} initial={editing.record} onSubmit={(v) => update(editing.id, v)} onDone={(r) => r.notice && showToast(r.notice)} />
      )}
      {deleting && (
        <DeleteRecordDialog open onClose={() => setDeleting(null)} title={deleting.title} linkedReading={deleting.linkedReading}
          onSubmit={() => remove(deleting.id)} onDone={(r) => r.notice && showToast(r.notice)} />
      )}
    </>
  )
}
