// 데모 안내 띠 (Figma 9:979 · 16:951): "데모 모드 · " 뒤에 화면마다 다른 안내
export function DemoBanner({ children }: { children: React.ReactNode }) {
  return <p className="demo-banner"><span className="icon icon--info" />데모 모드 · {children}</p>
}
