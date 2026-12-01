/** 같은 매개변수가 반복되면 첫 값을 사용한다. */
export function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

/** 유니코드 문자를 중간에서 자르면 외부 링크를 인코딩할 수 없다. */
export function searchTerm(value: string | string[] | undefined): string {
  return Array.from((firstParam(value) ?? '').trim()).slice(0, 50).join('')
}
