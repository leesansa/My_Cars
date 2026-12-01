'use client'
// 창 안 입력 폼의 제출 상태: 저장 중 버튼 막기, 서버 오류는 칸 아래로, 성공하면 onDone(결과)
import { useState, useTransition } from 'react'
import type { ActionResult } from '@/types'
import type { FieldErrors } from '@/lib/validation/fields'

export function useDialogForm(onDone: (result: ActionResult) => void) {
  const [errors, setErrors] = useState<FieldErrors>({})
  const [pending, startTransition] = useTransition()

  function run(action: () => Promise<ActionResult>) {
    startTransition(async () => {
      const result = await action()
      if (result.fieldErrors && Object.keys(result.fieldErrors).length) {
        setErrors(result.fieldErrors)
        requestAnimationFrame(() => document.querySelector<HTMLElement>('.dialog[open] [aria-invalid="true"]')?.focus())
        return
      }
      setErrors({})
      onDone(result)
    })
  }

  return { errors, pending, run, reset: () => setErrors({}) }
}
