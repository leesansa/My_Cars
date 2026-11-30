// Figma 노드 트리를 한 줄씩 출력 (디자인 값 읽기용)
// 사용: node scripts/figma/dump.mjs <nodeId> [--depth N] [--fig design/mycar.fig] [--vars]
import { DEFAULT_FIG, hex, loadFig } from './fig.mjs'

const args = process.argv.slice(2)
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d }
const rootId = args.find((a) => /^\d+[:-]\d+$/.test(a))?.replace('-', ':')
const maxDepth = Number(opt('--depth', 99))
const fig = loadFig(opt('--fig', DEFAULT_FIG))

if (args.includes('--vars') || !rootId) {
  for (const [k, v] of Object.entries(fig.variables)) console.log(`${k.padEnd(16)} ${v}`)
  if (!rootId) process.exit(0)
}

const r1 = (x) => +Number(x).toFixed(1)
const paints = (list) => (list || []).filter((p) => p.visible !== false).map((p) => {
  if (p.type === 'SOLID') return hex(p.color, p.opacity ?? 1)
  if (p.type?.startsWith('GRADIENT')) return `${p.type.replace('GRADIENT_', '').toLowerCase()}(${(p.stops || []).map((s) => `${hex(s.color)} ${Math.round(s.position * 100)}%`).join(', ')})`
  return p.type.toLowerCase()
}).join('+')

function describe(n) {
  const parts = [`[${n.guid.sessionID}:${n.guid.localID}]`, n.type, JSON.stringify(n.name)]
  if (n.size) parts.push(`${r1(n.size.x)}×${r1(n.size.y)}`)
  if (n.transform) parts.push(`@${r1(n.transform.m02)},${r1(n.transform.m12)}`)
  if (n.stackMode && n.stackMode !== 'NONE') {
    parts.push(`layout=${n.stackMode === 'HORIZONTAL' ? 'row' : 'col'}`)
    if (n.stackSpacing) parts.push(`gap=${r1(n.stackSpacing)}`)
    const pad = [n.stackVerticalPadding ?? 0, n.stackPaddingRight ?? n.stackHorizontalPadding ?? 0, n.stackPaddingBottom ?? n.stackVerticalPadding ?? 0, n.stackHorizontalPadding ?? 0].map(r1)
    if (pad.some(Boolean)) parts.push(`pad=${pad.join(',')}`)
    if (n.stackPrimaryAlignItems) parts.push(`main=${n.stackPrimaryAlignItems}`)
    if (n.stackCounterAlignItems) parts.push(`cross=${n.stackCounterAlignItems}`)
  }
  const fill = paints(n.fillPaints)
  if (fill && n.type !== 'TEXT') parts.push(`fill=${fill}`)
  const stroke = paints(n.strokePaints)
  if (stroke) parts.push(`stroke=${stroke}/${r1(n.strokeWeight ?? 1)}`)
  const corners = [n.rectangleTopLeftCornerRadius, n.rectangleTopRightCornerRadius, n.rectangleBottomRightCornerRadius, n.rectangleBottomLeftCornerRadius]
  if (n.cornerRadius) parts.push(`r=${r1(n.cornerRadius)}`)
  else if (corners.some(Boolean)) parts.push(`r=${corners.map((c) => r1(c ?? 0)).join(',')}`)
  if (n.opacity != null && n.opacity < 1) parts.push(`opacity=${r1(n.opacity)}`)
  for (const e of (n.effects || []).filter((x) => x.visible !== false)) parts.push(`${e.type.toLowerCase()}=${hex(e.color)} ${r1(e.offset?.x ?? 0)},${r1(e.offset?.y ?? 0)} blur${r1(e.radius ?? 0)} spread${r1(e.spread ?? 0)}`)
  if (n.type === 'TEXT') {
    const lh = n.lineHeight ? `${r1(n.lineHeight.value)}${n.lineHeight.units === 'PERCENT' ? '%' : 'px'}` : ''
    const ls = n.letterSpacing?.value ? ` ls${r1(n.letterSpacing.value)}${n.letterSpacing.units === 'PERCENT' ? '%' : 'px'}` : ''
    parts.push(`font=${n.fontSize}/${lh} ${n.fontName?.style}${ls} ${fill}`, JSON.stringify(n.textData?.characters ?? ''))
  }
  return parts.join(' ')
}

function walk(id, depth) {
  const n = fig.nodes.get(id)
  if (!n) { console.error(`노드 ${id} 없음`); process.exit(1) }
  if (n.visible === false) return
  console.log('  '.repeat(depth) + describe(n))
  if (depth < maxDepth) for (const c of fig.children.get(id) || []) walk(c, depth + 1)
}
walk(rootId, 0)
