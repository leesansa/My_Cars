// Figma .fig 파일 읽기 (Figma MCP 호출 한도 없이 디자인 값을 보려고). 의존성 없이 node 내장 모듈만 쓴다
// 구조: zip → canvas.fig → "fig-kiwi" 헤더 + [스키마 청크(deflate-raw)] + [데이터 청크(zstd 또는 deflate-raw)]
import { readFileSync } from 'node:fs'
import zlib from 'node:zlib'

export const DEFAULT_FIG = 'design/mycar.fig'

/** zip 안의 파일 하나 꺼내기 (중앙 디렉터리 기준 — 로컬 헤더의 크기가 0 인 data descriptor 형식도 읽음) */
function unzipEntry(zip, wanted) {
  let eocd = zip.length - 22
  while (eocd >= 0 && zip.readUInt32LE(eocd) !== 0x06054b50) eocd--
  if (eocd < 0) throw new Error('zip 이 아닙니다')
  let p = zip.readUInt32LE(eocd + 16)
  for (let n = zip.readUInt16LE(eocd + 10); n--;) {
    const method = zip.readUInt16LE(p + 10)
    const size = zip.readUInt32LE(p + 20)
    const nameLen = zip.readUInt16LE(p + 28)
    const name = zip.subarray(p + 46, p + 46 + nameLen).toString()
    const local = zip.readUInt32LE(p + 42)
    if (name === wanted) {
      const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28)
      const data = zip.subarray(start, start + size)
      return method === 8 ? zlib.inflateRawSync(data) : data
    }
    p += 46 + nameLen + zip.readUInt16LE(p + 30) + zip.readUInt16LE(p + 32)
  }
  throw new Error(`${wanted} 가 zip 에 없습니다`)
}

const inflate = (c) => (c.readUInt32LE(0) === 0xfd2fb528 ? zlib.zstdDecompressSync(c) : zlib.inflateRawSync(c))

class Reader {
  constructor(b) { this.b = b; this.i = 0 }
  byte() { return this.b[this.i++] }
  bool() { return this.byte() !== 0 }
  uint() { let r = 0, s = 0, c; do { c = this.byte(); r |= (c & 127) << s; s += 7 } while (c & 128 && s < 35); return r >>> 0 }
  int() { const v = this.uint(); return v & 1 ? ~(v >>> 1) : v >>> 1 }
  uint64() { let r = 0n, s = 0n, c; do { c = this.byte(); r |= BigInt(c & 127) << s; s += 7n } while (c & 128 && s < 70n); return Number(r) }
  float() {
    // kiwi 는 지수 비트를 앞으로 돌려 저장한다
    const first = this.byte()
    if (first === 0) return 0
    let bits = first | (this.byte() << 8) | (this.byte() << 16) | (this.byte() << 24)
    bits = (bits << 23) | (bits >>> 9)
    const dv = new DataView(new ArrayBuffer(4)); dv.setInt32(0, bits); return dv.getFloat32(0)
  }
  string() { const s = this.i; while (this.b[this.i] !== 0) this.i++; const r = this.b.subarray(s, this.i).toString('utf8'); this.i++; return r }
  bytes() { const n = this.uint(); const r = Uint8Array.from(this.b.subarray(this.i, this.i + n)); this.i += n; return r }
}

const BUILTIN = { [-1]: 'bool', [-2]: 'byte', [-3]: 'int', [-4]: 'uint', [-5]: 'float', [-6]: 'string', [-7]: 'int64', [-8]: 'uint64' }

function decodeKiwi(schemaBuf, dataBuf) {
  const sr = new Reader(schemaBuf)
  const defs = []
  for (let n = sr.uint(); n--;) {
    const name = sr.string(), kind = sr.byte(), fields = []
    for (let m = sr.uint(); m--;) fields.push({ name: sr.string(), type: sr.int(), isArray: sr.bool(), value: sr.uint() })
    defs.push({ name, kind, fields, byValue: new Map(fields.map((f) => [f.value, f])) })
  }
  const one = (r, type) => {
    switch (BUILTIN[type]) {
      case 'bool': return r.bool()
      case 'byte': return r.byte()
      case 'int': return r.int()
      case 'uint': return r.uint()
      case 'float': return r.float()
      case 'string': return r.string()
      case 'int64': case 'uint64': return r.uint64()
      default: return decode(r, defs[type])
    }
  }
  const field = (r, f) => {
    if (!f.isArray) return one(r, f.type)
    if (BUILTIN[f.type] === 'byte') return r.bytes()
    const a = []; for (let n = r.uint(); n--;) a.push(one(r, f.type)); return a
  }
  function decode(r, def) {
    if (def.kind === 0) { const v = r.uint(); return def.byValue.get(v)?.name ?? v } // enum
    const out = {}
    if (def.kind === 1) { for (const f of def.fields) out[f.name] = field(r, f); return out } // struct
    for (;;) { // message
      const v = r.uint(); if (v === 0) return out
      const f = def.byValue.get(v); if (!f) throw new Error(`${def.name} 에 필드 ${v} 없음`)
      out[f.name] = field(r, f)
    }
  }
  return decode(new Reader(dataBuf), defs.find((d) => d.name === 'Message'))
}

export const nodeId = (guid) => `${guid.sessionID}:${guid.localID}`

export function hex(c, opacity = 1) {
  const a = (c.a ?? 1) * opacity
  return '#' + [c.r, c.g, c.b].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('') + (a < 0.999 ? `/${a.toFixed(2)}` : '')
}

/** .fig 를 읽어 노드 맵 · 자식 목록 · 바이너리 blob · 변수 값을 돌려준다 */
export function loadFig(path = DEFAULT_FIG) {
  const canvas = unzipEntry(readFileSync(path), 'canvas.fig')
  if (canvas.subarray(0, 8).toString() !== 'fig-kiwi') throw new Error('fig-kiwi 형식이 아닙니다')
  const chunks = []
  for (let o = 12; o < canvas.length;) { const n = canvas.readUInt32LE(o); chunks.push(canvas.subarray(o + 4, o + 4 + n)); o += 4 + n }
  const msg = decodeKiwi(inflate(chunks[0]), inflate(chunks[1]))

  const nodes = new Map()
  const children = new Map()
  for (const n of msg.nodeChanges) nodes.set(nodeId(n.guid), n)
  for (const n of msg.nodeChanges) {
    if (!n.parentIndex) continue
    const p = nodeId(n.parentIndex.guid)
    if (!children.has(p)) children.set(p, [])
    children.get(p).push({ id: nodeId(n.guid), pos: n.parentIndex.position })
  }
  // 형제 순서는 position 문자열 순 (Figma 레이어 순서)
  const ordered = new Map([...children].map(([k, v]) => [k, v.sort((a, b) => (a.pos < b.pos ? -1 : 1)).map((x) => x.id)]))

  const variables = {}
  for (const n of msg.nodeChanges.filter((x) => x.type === 'VARIABLE')) {
    const v = n.variableDataValues?.entries?.[0]?.variableData?.value
    variables[n.name] = v?.colorValue ? hex(v.colorValue) : v?.floatValue ?? v?.textValue ?? null
  }
  return { nodes, children: ordered, blobs: (msg.blobs || []).map((b) => b.bytes), variables }
}
