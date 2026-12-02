// "데모로 둘러보기": POST /demo 가 데모 세션을 만들고 대시보드로 보낸다 (링크 미리 불러오기로 세션이 생기지 않게 폼으로)
export function DemoButton({ className, children = '데모로 둘러보기' }: { className: string; children?: React.ReactNode }) {
  return (
    <form action="/demo" method="post">
      <button type="submit" className={className}>{children}</button>
    </form>
  )
}
