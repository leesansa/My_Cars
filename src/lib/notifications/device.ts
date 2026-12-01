// 구독 기기 이름 (Figma 18:1214 "Chrome · Windows"). 브라우저가 보낸 user-agent 로 짐작한다
export function deviceLabel(ua: string | null): string {
  if (!ua) return '알 수 없는 기기'
  const os = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android'
    : /Windows/.test(ua) ? 'Windows' : /Mac OS X|Macintosh/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : null
  // 순서 중요: Edge · Samsung · Whale 은 UA 에 Chrome 도 들어 있고, Chrome 은 Safari 도 들어 있다
  const browser = /Edg\//.test(ua) ? 'Edge' : /SamsungBrowser/.test(ua) ? '삼성 인터넷' : /Whale/.test(ua) ? '웨일'
    : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : null
  return [browser, os].filter(Boolean).join(' · ') || '알 수 없는 기기'
}
