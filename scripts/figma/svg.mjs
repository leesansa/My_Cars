// Figma 노드 아래 벡터를 SVG 파일로 (아이콘 내보내기)
// 사용: node scripts/figma/svg.mjs <nodeId> <out.svg> [--fig design/mycar.fig] [--color currentColor]
//   --color 를 주면 모든 칠을 그 색으로 바꾼다 (CSS color 로 아이콘 색을 바꿀 때)
import { writeFileSync } from 'node:fs'
import { DEFAULT_FIG, hex, loadFig } from './fig.mjs'

const args = process.argv.slice(2)
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d }
const [rawId, out] = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
const rootId = rawId.replace('-', ':')
const forceColor = opt('--color', null)
const fig = loadFig(opt('--fig', DEFAULT_FIG))

/** commandsBlob → SVG path. 명령 바이트 0=Z 1=M 2=L 3=Q 4=C, 좌표는 float32 LE */
function toPath(bytes) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const ARGS = { 0: 0, 1: 2, 2: 2, 3: 4, 4: 6 }
  const LETTER = { 0: 'Z', 1: 'M', 2: 'L', 3: 'Q', 4: 'C' }
  let i = 0, d = ''
  while (i < bytes.length) {
    const cmd = bytes[i++]
    if (!(cmd in ARGS)) throw new Error(`알 수 없는 명령 ${cmd}`)
    const nums = []
    for (let k = 0; k < ARGS[cmd]; k++) { nums.push(+dv.getFloat32(i, true).toFixed(3)); i += 4 }
    d += LETTER[cmd] + nums.join(' ')
  }
  return d
}

const matrix = (t) => (t ? `matrix(${[t.m00, t.m10, t.m01, t.m11, t.m02, t.m12].map((v) => +v.toFixed(4)).join(' ')})` : '')
const color = (paint) => forceColor ?? hex(paint.color, paint.opacity ?? 1).replace(/\/([\d.]+)$/, '')
const alpha = (paint) => (paint.color.a ?? 1) * (paint.opacity ?? 1)

function render(id, isRoot) {
  const n = fig.nodes.get(id)
  if (!n || n.visible === false) return ''
  let body = ''
  const solid = (list) => (list || []).filter((p) => p.visible !== false && p.type === 'SOLID')
  for (const [geoms, list] of [[n.fillGeometry, solid(n.fillPaints)], [n.strokeGeometry, solid(n.strokePaints)]]) {
    if (!geoms?.length || !list.length || n.type === 'TEXT') continue
    if (['FRAME', 'INSTANCE', 'SYMBOL'].includes(n.type) && geoms === n.fillGeometry) continue // 프레임 배경은 아이콘에서 뺀다
    for (const g of geoms) {
      const a = alpha(list[0])
      body += `<path d="${toPath(fig.blobs[g.commandsBlob])}" fill="${color(list[0])}"${a < 0.999 ? ` fill-opacity="${a.toFixed(2)}"` : ''}${g.windingRule === 'ODD' ? ' fill-rule="evenodd"' : ''}/>`
    }
  }
  for (const c of fig.children.get(id) || []) body += render(c, false)
  if (!body) return ''
  return isRoot ? body : `<g transform="${matrix(n.transform)}">${body}</g>`
}

const root = fig.nodes.get(rootId)
if (!root) throw new Error(`노드 ${rootId} 없음`)
const w = +root.size.x.toFixed(2), h = +root.size.y.toFixed(2)
writeFileSync(out, `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${render(rootId, true)}</svg>\n`)
console.log(`${out} (${w}×${h})`)
