'use client'
// 정비 완료 버튼 · 정비 기록 표 (Figma 10:139 · 10:253). 창을 열고, 저장 결과를 화면 위 알림으로 보여 준다
import Link from 'next/link'
import { useState } from 'react'
import { RecordDialog } from '@/components/records/RecordDialog'
import type { IsoDate } from '@/lib/domain/types'
import type { ActionResult, ItemDetail, RecordValue } from '@/types'

type Actions = {
  add: (values: RecordValue) => Promise<ActionResult>
  update: (recordId: string, values: RecordValue) => Promise<ActionResult>
}

export function CompleteButton({ d, today, add }: { d: ItemDetail; today: IsoDate; add: Actions['add'] }) {
  const [open, setOpen] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  return (
    <>
      <button type="button" className="button button--primary" onClick={() => setOpen(true)}>
        <span className="icon icon--check" />정비 완료
      </button>
      <RecordDialog open={open} onClose={() => setOpen(false)} mode="add" itemName={d.name} readings={d.readings} today={today}
        onSubmit={add} onDone={(r) => setNotice(r.notice ?? null)} />
      {notice && <p className="maintenance__notice" role="status">{notice}</p>}
    </>
  )
}

export function RecordTable({ d, today, update }: { d: ItemDetail; today: IsoDate; update: Actions['update'] }) {
  const [editing, setEditing] = useState<ItemDetail['records'][number] | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  return (
    <section className="maintenance__records" aria-labelledby="records-title">
      <div className="maintenance__records-head">
        <h2 className="maintenance__heading" id="records-title">정비 기록</h2>
        <Link className="maintenance__more" href="/records">전체 기록 보기<span className="icon icon--chevron-right" /></Link>
      </div>
      {notice && <p className="maintenance__notice" role="status">{notice}</p>}
      {d.records.length === 0 ? (
        <p className="maintenance__empty">아직 정비 기록이 없어요. 교체했다면 “정비 완료”로 기록해 주세요.</p>
      ) : (
        <table className="maintenance__table">
          <thead>
            <tr><th scope="col">정비일</th><th scope="col">주행거리</th><th scope="col">비용</th><th scope="col">메모</th><th scope="col"><span className="sr-only">수정</span></th></tr>
          </thead>
          <tbody>
            {d.records.map((r) => (
              <tr key={r.id}>
                <th scope="row">{r.date}</th>
                <td data-label="주행거리">{r.km}</td>
                <td data-label="비용">{r.cost}</td>
                <td data-label="메모">{r.memo}</td>
                <td>
                  <button type="button" className="maintenance__edit" onClick={() => setEditing(r)} aria-label={`${r.date} 정비 기록 수정`}>수정</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {editing && (
        <RecordDialog key={editing.id} open onClose={() => setEditing(null)} mode="edit" itemName={d.name} readings={d.readings} today={today}
          initial={editing.value} onSubmit={(v) => update(editing.id, v)} onDone={(r) => setNotice(r.notice ?? null)} />
      )}
    </section>
  )
}
