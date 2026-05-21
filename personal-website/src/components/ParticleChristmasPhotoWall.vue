<script setup lang="ts">
/**
 * ParticleChristmasPhotoWall.vue — 粒子圣诞树场景（Canvas）
 * 阶梯分层外圈 + 径向辐条勾勒锥形剪影，中心光柱；底盘弱化；三维散布拍立得；约 60s 旋转。
 * 每张图 URL 最多一枚。
 */
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'

const ROTATION_PERIOD_SEC = 60
/** 场景绕竖轴转速；prefers-reduced-motion 时可为 0 */
let SCENE_ROTATION_RAD_PER_SEC = (Math.PI * 2) / ROTATION_PERIOD_SEC

/** 略短焦距 → 场景略放大，树更易占满视野 */
const FOCAL_LENGTH_PX = 465

/** 透视分母钳制（略宽以增强纵深） */
const FRUSTUM_NEAR = 0.52
const FRUSTUM_FAR = 1.68

/** 粒子规模：启动时按设备与「减少动效」偏好分级，避免低端机卡顿 */
let TREE_STEPPED_LAYERS = 16
let TREE_RIM_BASE_COUNT = 52
let TREE_SPOKE_COUNT = 10
let TREE_SPOKE_SEGMENTS = 7
let TREE_SURFACE_GLITTER = 420
let TREE_SPINE_COUNT = 260
let DISK_PARTICLE_COUNT = 780
let STAR_FIELD_COUNT = 520

function resolveParticleTier(): 'high' | 'medium' | 'low' {
  if (typeof window === 'undefined') return 'high'
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'low'
  const cores = navigator.hardwareConcurrency ?? 4
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory
  if (cores <= 2) return 'low'
  if (cores <= 4 || (typeof mem === 'number' && mem <= 4)) return 'medium'
  return 'high'
}

function applyParticleTier() {
  const reduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (reduced) {
    SCENE_ROTATION_RAD_PER_SEC = 0
    TREE_STEPPED_LAYERS = 8
    TREE_RIM_BASE_COUNT = 26
    TREE_SPOKE_COUNT = 6
    TREE_SPOKE_SEGMENTS = 5
    TREE_SURFACE_GLITTER = 96
    TREE_SPINE_COUNT = 72
    DISK_PARTICLE_COUNT = 200
    STAR_FIELD_COUNT = 140
    return
  }

  SCENE_ROTATION_RAD_PER_SEC = (Math.PI * 2) / ROTATION_PERIOD_SEC
  const tier = resolveParticleTier()

  if (tier === 'high') {
    TREE_STEPPED_LAYERS = 16
    TREE_RIM_BASE_COUNT = 52
    TREE_SPOKE_COUNT = 10
    TREE_SPOKE_SEGMENTS = 7
    TREE_SURFACE_GLITTER = 420
    TREE_SPINE_COUNT = 260
    DISK_PARTICLE_COUNT = 780
    STAR_FIELD_COUNT = 520
  } else if (tier === 'medium') {
    TREE_STEPPED_LAYERS = 12
    TREE_RIM_BASE_COUNT = 40
    TREE_SPOKE_COUNT = 8
    TREE_SPOKE_SEGMENTS = 6
    TREE_SURFACE_GLITTER = 240
    TREE_SPINE_COUNT = 170
    DISK_PARTICLE_COUNT = 480
    STAR_FIELD_COUNT = 320
  } else {
    TREE_STEPPED_LAYERS = 9
    TREE_RIM_BASE_COUNT = 30
    TREE_SPOKE_COUNT = 7
    TREE_SPOKE_SEGMENTS = 5
    TREE_SURFACE_GLITTER = 140
    TREE_SPINE_COUNT = 110
    DISK_PARTICLE_COUNT = 300
    STAR_FIELD_COUNT = 200
  }
}

/** 照片屏幕半边长范围（逻辑像素，再乘透视 scale） */
const PHOTO_HALF_MIN_PX = 12
const PHOTO_HALF_MAX_PX = 34

const PLACEHOLDER_FILL = '#2a2a2e'
const HOVER_LERP_SPEED = 14
const HOVER_SCALE = 1.1
const HOVER_BRIGHTNESS = 1.2

const DEFAULT_PHOTOS = [
  'https://picsum.photos/id/1015/600/600',
  'https://picsum.photos/id/1018/600/600',
  'https://picsum.photos/id/1039/600/600',
]

const MAX_PHOTOS_CAP = 220

export interface PhotoDetailMeta {
  src: string
  title: string
  caption?: string
}

const props = withDefaults(
  defineProps<{
    photos?: string[]
    variant?: 'default' | 'immersive'
    /** 与 photos 对应：用于详情侧栏标题与说明（按 src 匹配） */
    photoDetails?: PhotoDetailMeta[]
  }>(),
  { photos: undefined, variant: 'default', photoDetails: undefined },
)

const photoUrls = computed(() => {
  const list = props.photos?.length ? props.photos : DEFAULT_PHOTOS
  return list.slice(0, MAX_PHOTOS_CAP)
})

const wrapRef = ref<HTMLElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const modalOpen = ref(false)
const modalSrc = ref('')
const modalVisible = ref(false)
const hoverSrc = ref<string | null>(null)
const commentDraft = ref('')

const modalMeta = computed(() => {
  const src = modalSrc.value
  if (!src || !props.photoDetails?.length) return null
  return props.photoDetails.find((p) => p.src === src) ?? null
})

const modalTitle = computed(() => modalMeta.value?.title?.trim() || '相册预览')
const modalCaption = computed(() => modalMeta.value?.caption?.trim() || '')

type CacheEntry = HTMLImageElement | 'err'
const imageCache = new Map<string, CacheEntry>()

interface PhotoSlot {
  src: string
  img: HTMLImageElement | null
  wx: number
  wy: number
  wz: number
  halfPx: number
  hoverT: number
}

interface SparkParticle {
  wx: number
  wy: number
  wz: number
  w: number
  a: number
  phase: number
}

interface StarDot {
  x: number
  y: number
  vx: number
  vy: number
  tw: number
  shape: number
  r: number
}

interface HitPhoto {
  sx: number
  sy: number
  half: number
  src: string
  drawKey: number
}

/** 场景锚点（世界坐标：yw 越大越靠画面上方） */
interface LayoutMetrics {
  cx: number
  baseY: number
  diskWy: number
  treeWyBottom: number
  treeWyTop: number
  diskRx: number
  diskRz: number
  treeRMax: number
}

let ctx: CanvasRenderingContext2D | null = null
let cw = 0
let ch = 0
let dpr = 1

let photoSlots: PhotoSlot[] = []
let diskParticles: SparkParticle[] = []
let treeParticles: SparkParticle[] = []
let stars: StarDot[] = []
let layoutM: LayoutMetrics | null = null

let rotation = 0
let lastT = 0
let raf = 0
let hitPhotos: HitPhoto[] = []

let effectivePhotoUrls: string[] = []

/** flex 首帧常见 client 为 0；勿把 cw/ch 写成 2，否则 tick 永因 <8 提前返回 → 黑屏 */
let resizeRetryCount = 0
const RESIZE_RETRY_MAX = 96

function isCrossOriginSrc(src: string): boolean {
  if (typeof window === 'undefined') return false
  try {
    return new URL(src, window.location.href).origin !== window.location.origin
  } catch {
    return false
  }
}

function loadImageCached(src: string): Promise<HTMLImageElement | null> {
  const hit = imageCache.get(src)
  if (hit instanceof HTMLImageElement && hit.complete && hit.naturalWidth > 0) {
    return Promise.resolve(hit)
  }
  if (hit === 'err') return Promise.resolve(null)

  return new Promise((resolve) => {
    const im = new Image()
    if (isCrossOriginSrc(src)) im.crossOrigin = 'anonymous'
    im.decoding = 'async'
    im.onload = () => {
      imageCache.set(src, im)
      resolve(im)
    }
    im.onerror = () => {
      imageCache.set(src, 'err')
      resolve(null)
    }
    im.src = src
  })
}

function attachCachedImagesToSlots() {
  for (const s of photoSlots) {
    const c = imageCache.get(s.src)
    s.img = c instanceof HTMLImageElement ? c : null
  }
}

async function prefetchSlotImages() {
  await Promise.all(
    photoSlots.map(async (slot) => {
      slot.img = await loadImageCached(slot.src)
    }),
  )
}

function computeLayoutMetrics(): LayoutMetrics {
  const cx = cw * 0.5
  const baseY = ch * (1 - 0.02)
  /* 底盘椭圆略抬高；树体占满大部纵向高度（参考图贴底到接近顶栏） */
  const diskPy = baseY - ch * 0.048
  const diskWy = baseY - diskPy
  const treeBotPy = baseY - ch * 0.22
  const treeWyBottom = baseY - treeBotPy
  const treeTopPy = ch * 0.038
  const treeWyTop = baseY - treeTopPy
  return {
    cx,
    baseY,
    diskWy,
    treeWyBottom,
    treeWyTop,
    diskRx: cw * 0.56,
    diskRz: cw * 0.135,
    treeRMax: cw * 0.4,
  }
}

function jitter01(ix: number, iy: number, salt: number): number {
  const x = Math.sin(ix * 12.9898 + iy * 78.233 + salt * 31.415) * 43758.5453
  return x - Math.floor(x)
}

function project(
  xw: number,
  yw: number,
  zw: number,
  cosA: number,
  sinA: number,
  m: LayoutMetrics,
  fl: number,
) {
  const xr = xw * cosA + zw * sinA
  const zr = -xw * sinA + zw * cosA
  let denom = fl + zr
  denom = Math.max(fl * FRUSTUM_NEAR, Math.min(fl * FRUSTUM_FAR, denom))
  const scale = fl / denom
  const sx = m.cx + xr * scale
  const sy = m.baseY - yw * scale
  return { sx, sy, zr, scale }
}

function uniqueUrls(urls: string[]): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const u of urls) {
    if (seen.has(u)) continue
    seen.add(u)
    out.push(u)
  }
  return out
}

/** 三维散布照片：每张 URL 至多一张 */
function packFloatingPhotos(urls: string[], m: LayoutMetrics): PhotoSlot[] {
  const list = uniqueUrls(urls)
  if (!list.length) return []

  const out: PhotoSlot[] = []
  const xSpan = cw * 0.92
  const zSpan = cw * 0.78
  const yLo = m.treeWyBottom - ch * 0.05
  const yHi = m.treeWyTop + ch * 0.24

  for (let i = 0; i < list.length; i++) {
    const xw = (jitter01(i, 0, 11) - 0.5) * xSpan
    const wy = yLo + jitter01(i, 1, 13) * (yHi - yLo)
    const zw = (jitter01(i, 2, 17) - 0.5) * zSpan
    const halfPx =
      PHOTO_HALF_MIN_PX +
      (PHOTO_HALF_MAX_PX - PHOTO_HALF_MIN_PX) * jitter01(i, 4, 19)

    out.push({
      src: list[i]!,
      img: null,
      wx: xw,
      wy,
      wz: zw,
      halfPx,
      hoverT: 0,
    })
  }
  return out
}

function rng01(s: number): number {
  const x = Math.sin(s * 127.1) * 43758.5453
  return x - Math.floor(x)
}

function rebuildDiskParticles(m: LayoutMetrics) {
  diskParticles = []
  for (let i = 0; i < DISK_PARTICLE_COUNT; i++) {
    const u = rng01(i * 3) * Math.PI * 2
    const v = Math.sqrt(rng01(i * 5)) * 0.94 + 0.06
    const ring = 1 + Math.sin(u * 3 + rng01(i * 7) * 5) * 0.07
    const xw = Math.cos(u) * m.diskRx * v * ring
    const zw = Math.sin(u) * m.diskRz * v * ring
    const wy = m.diskWy + (rng01(i * 11) - 0.5) * (cw * 0.019)
    diskParticles.push({
      wx: xw,
      wy,
      wz: zw,
      w: 0.28 + rng01(i * 13) * 1.35,
      /* 底盘只做衬托，压低亮度突出锥形树 */
      a: 0.038 + rng01(i * 17) * 0.14,
      phase: rng01(i * 19) * Math.PI * 2,
    })
  }
}

function rebuildTreeParticles(m: LayoutMetrics) {
  treeParticles = []
  const wy0 = m.treeWyBottom
  const wy1 = m.treeWyTop
  const h = Math.max(40, wy1 - wy0)
  const L = TREE_STEPPED_LAYERS

  for (let layer = 0; layer < L; layer++) {
    const ft = layer / Math.max(1, L - 1)
    /* 线性层高 → 阶梯托盘感；底层宽、顶层窄 */
    const wy = wy0 + h * ft
    const radius = m.treeRMax * Math.pow(1 - ft, 0.76)
    if (radius < 6) continue

    const rimN = Math.max(
      40,
      Math.floor(TREE_RIM_BASE_COUNT * (0.65 + (radius / m.treeRMax) * 0.85)),
    )

    /* ---- 外圈亮环：每层「托盘」边缘 ---- */
    for (let k = 0; k < rimN; k++) {
      const ang = (k / rimN) * Math.PI * 2 + layer * 0.37
      const rr = radius * (0.91 + rng01(layer * 241 + k) * 0.09)
      const xw = Math.cos(ang) * rr
      const zw = Math.sin(ang) * rr
      treeParticles.push({
        wx: xw,
        wy: wy + (rng01(layer * 251 + k) - 0.5) * h * 0.012,
        wz: zw,
        w: 1.05 + rng01(layer * 257 + k) * 2.95,
        a: 0.38 + rng01(layer * 263 + k) * 0.42,
        phase: rng01(layer * 269 + k) * Math.PI * 2,
      })
    }

    /* ---- 径向辐条：读出圆锥三角形剪影 ---- */
    for (let sp = 0; sp < TREE_SPOKE_COUNT; sp++) {
      const ang = (sp / TREE_SPOKE_COUNT) * Math.PI * 2 + layer * 0.19
      for (let seg = 1; seg <= TREE_SPOKE_SEGMENTS; seg++) {
        const t = seg / TREE_SPOKE_SEGMENTS
        const rr = radius * t * 0.96
        const xw = Math.cos(ang) * rr
        const zw = Math.sin(ang) * rr
        treeParticles.push({
          wx: xw,
          wy: wy + (rng01(layer * 311 + sp * 17 + seg) - 0.5) * h * 0.01,
          wz: zw,
          w: 0.75 + rng01(layer * 317 + sp + seg) * 2.1,
          a: 0.22 + rng01(layer * 323 + sp) * 0.38,
          phase: rng01(layer * 331 + sp * 9 + seg) * Math.PI * 2,
        })
      }
    }
  }

  /* ---- 锥壳表层闪烁（靠外 40%～100% 半径，避免糊成一团） ---- */
  for (let i = 0; i < TREE_SURFACE_GLITTER; i++) {
    const ft = rng01(i * 3)
    const wy = wy0 + h * ft
    const radius = m.treeRMax * Math.pow(1 - ft, 0.76)
    if (radius < 8) continue
    const ang = rng01(i * 5) * Math.PI * 2
    const shell = 0.4 + rng01(i * 7) * 0.6
    const rr = radius * shell
    const xw = Math.cos(ang) * rr
    const zw = Math.sin(ang) * rr
    treeParticles.push({
      wx: xw,
      wy: wy + (rng01(i * 11) - 0.5) * h * 0.025,
      wz: zw,
      w: 0.5 + rng01(i * 13) * 1.85,
      a: 0.14 + rng01(i * 17) * 0.32,
      phase: rng01(i * 19) * Math.PI * 2,
    })
  }

  /* ---- 中心竖直光芯 ---- */
  for (let i = 0; i < TREE_SPINE_COUNT; i++) {
    const ft = rng01(i * 71)
    const wy = wy0 + h * Math.pow(ft, 0.86)
    const spread = m.treeRMax * 0.095 * Math.pow(1 - ft * 0.88, 1.1)
    treeParticles.push({
      wx: (rng01(i * 73) - 0.5) * spread * 2.2,
      wy,
      wz: (rng01(i * 75) - 0.5) * spread * 2.2,
      w: 0.95 + rng01(i * 77) * 3.2,
      a: 0.28 + rng01(i * 79) * 0.52,
      phase: rng01(i * 81) * Math.PI * 2,
    })
  }
}

function rebuildStars() {
  stars = []
  for (let i = 0; i < STAR_FIELD_COUNT; i++) {
    stars.push({
      x: Math.random() * cw,
      y: Math.random() * ch,
      vx: (Math.random() - 0.5) * 10,
      vy: (Math.random() - 0.5) * 10,
      tw: Math.random() * Math.PI * 2,
      shape: Math.floor(Math.random() * 11),
      r: 0.55 + Math.random() * 2.95,
    })
  }
}

function layoutScene(urls: string[]) {
  layoutM = computeLayoutMetrics()
  const m = layoutM
  photoSlots = packFloatingPhotos(urls.length ? urls : [''], m)
  rebuildDiskParticles(m)
  rebuildTreeParticles(m)
  attachCachedImagesToSlots()
}

function drawStarShape(g: CanvasRenderingContext2D, shape: number, r: number, alpha: number) {
  g.strokeStyle = `rgba(255,255,255,${alpha})`
  g.fillStyle = `rgba(255,255,255,${alpha * 0.85})`
  g.lineWidth = 1
  if (shape === 0) {
    g.fillRect(-r * 0.45, -r * 0.45, r * 0.9, r * 0.9)
    return
  }
  if (shape === 1) {
    g.beginPath()
    g.arc(0, 0, r * 0.45, 0, Math.PI * 2)
    g.fill()
    return
  }
  if (shape === 2) {
    g.beginPath()
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2 - Math.PI / 2
      const x = Math.cos(ang) * r
      const y = Math.sin(ang) * r
      if (i === 0) g.moveTo(x, y)
      else g.lineTo(x, y)
    }
    g.closePath()
    g.stroke()
    return
  }
  if (shape === 3) {
    for (let k = 0; k < 6; k++) {
      g.beginPath()
      g.moveTo(0, 0)
      g.lineTo(0, -r)
      g.stroke()
      g.rotate(Math.PI / 3)
    }
    return
  }
  if (shape === 4) {
    g.beginPath()
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 - Math.PI / 2
      const x = Math.cos(ang) * r * 0.55
      const y = Math.sin(ang) * r * 0.55
      if (i === 0) g.moveTo(x, y)
      else g.lineTo(x, y)
    }
    g.closePath()
    g.stroke()
    return
  }
  if (shape === 5) {
    g.beginPath()
    g.moveTo(-r * 0.55, 0)
    g.lineTo(r * 0.55, 0)
    g.moveTo(0, -r * 0.55)
    g.lineTo(0, r * 0.55)
    g.stroke()
    return
  }
  if (shape === 6) {
    g.beginPath()
    g.arc(0, 0, r * 0.42, 0, Math.PI * 2)
    g.stroke()
    return
  }
  if (shape === 7) {
    g.beginPath()
    g.moveTo(0, -r)
    g.lineTo(r * 0.48, 0)
    g.lineTo(0, r)
    g.lineTo(-r * 0.48, 0)
    g.closePath()
    g.stroke()
    return
  }
  if (shape === 8) {
    g.beginPath()
    g.arc(r * 0.15, -r * 0.08, r * 0.52, -Math.PI * 0.85, Math.PI * 0.35)
    g.arc(-r * 0.12, -r * 0.02, r * 0.42, Math.PI * 0.25, Math.PI * 1.35)
    g.stroke()
    return
  }
  if (shape === 9) {
    for (let k = 0; k < 6; k++) {
      g.beginPath()
      g.moveTo(0, 0)
      g.lineTo(0, -r * 0.62)
      g.moveTo(0, -r * 0.38)
      g.lineTo(-r * 0.22, -r * 0.55)
      g.moveTo(0, -r * 0.38)
      g.lineTo(r * 0.22, -r * 0.55)
      g.stroke()
      g.rotate(Math.PI / 3)
    }
    return
  }
  g.beginPath()
  g.arc(0, 0, r * 0.35, 0, Math.PI * 2)
  g.stroke()
}

function drawBackgroundStars(now: number, dt: number) {
  if (!ctx) return
  const g = ctx
  for (const s of stars) {
    s.x += s.vx * dt
    s.y += s.vy * dt
    if (s.x < -8) s.x = cw + 8
    if (s.x > cw + 8) s.x = -8
    if (s.y < -8) s.y = ch + 8
    if (s.y > ch + 8) s.y = -8
    const tw = 0.28 + 0.42 * Math.sin(now * 0.0018 + s.tw)
    const alpha = 0.16 + tw * 0.58
    g.save()
    g.translate(s.x, s.y)
    drawStarShape(g, s.shape, s.r, alpha)
    g.restore()
  }
}

function drawHeartTopper(
  g: CanvasRenderingContext2D,
  m: LayoutMetrics,
  cosA: number,
  sinA: number,
  fl: number,
  now: number,
) {
  const { sx, sy, scale } = project(0, m.treeWyTop + cw * 0.014, 0, cosA, sinA, m, fl)
  const pulse = 0.78 + 0.22 * Math.sin(now * 0.003)
  g.save()
  g.translate(sx, sy)
  g.scale(scale * pulse, scale * pulse)
  g.beginPath()
  const s = 1
  g.moveTo(0, 4 * s)
  g.bezierCurveTo(-16 * s, -10 * s, -13 * s, -22 * s, 0, -14 * s)
  g.bezierCurveTo(13 * s, -22 * s, 16 * s, -10 * s, 0, 4 * s)
  g.closePath()
  g.fillStyle = `rgba(255,255,255,${0.72 + pulse * 0.22})`
  g.shadowColor = 'rgba(255,255,255,0.55)'
  g.shadowBlur = 12
  g.fill()
  g.shadowBlur = 0
  g.strokeStyle = `rgba(255,255,255,${0.35 + pulse * 0.25})`
  g.lineWidth = 1
  g.stroke()
  g.restore()
}

function drawPolaroidScreen(
  g: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  half: number,
  img: HTMLImageElement | null,
  hoverT: number,
  depthAlpha: number,
) {
  const scaleMul = 1 + (HOVER_SCALE - 1) * hoverT
  const drawHalf = half * scaleMul
  const border = 1
  const inner = Math.max(2, drawHalf - border)

  g.save()
  g.globalAlpha = depthAlpha

  g.shadowColor = 'rgba(255,255,255,0.22)'
  g.shadowBlur = drawHalf * 0.12
  g.shadowOffsetY = 0
  g.fillStyle = '#ffffff'
  g.fillRect(sx - drawHalf, sy - drawHalf, drawHalf * 2, drawHalf * 2)

  g.shadowBlur = 0

  if (img && img.complete && img.naturalWidth > 0) {
    g.save()
    g.beginPath()
    g.rect(sx - inner, sy - inner, inner * 2, inner * 2)
    g.clip()
    const iw = img.naturalWidth
    const ih = img.naturalHeight
    const side = Math.min(iw, ih)
    const ox = (iw - side) / 2
    const oy = (ih - side) / 2
    g.drawImage(img, ox, oy, side, side, sx - inner, sy - inner, inner * 2, inner * 2)
    g.restore()
  } else {
    g.fillStyle = PLACEHOLDER_FILL
    g.fillRect(sx - inner, sy - inner, inner * 2, inner * 2)
  }

  if (hoverT > 0.02) {
    g.save()
    g.beginPath()
    g.rect(sx - inner, sy - inner, inner * 2, inner * 2)
    g.clip()
    g.globalCompositeOperation = 'screen'
    g.globalAlpha = hoverT * (HOVER_BRIGHTNESS - 1) * 0.55
    g.fillStyle = '#ffffff'
    g.fillRect(sx - inner, sy - inner, inner * 2, inner * 2)
    g.restore()
  }

  g.globalAlpha = depthAlpha
  g.strokeStyle = 'rgba(252,252,255,0.94)'
  g.lineWidth = 1
  g.strokeRect(sx - drawHalf + 0.5, sy - drawHalf + 0.5, drawHalf * 2 - 1, drawHalf * 2 - 1)

  g.restore()
}

interface DrawItem {
  z: number
  draw: () => void
}

function pushSparkDraws(
  items: DrawItem[],
  list: SparkParticle[],
  g: CanvasRenderingContext2D,
  cosA: number,
  sinA: number,
  m: LayoutMetrics,
  fl: number,
  now: number,
  dt: number,
  extraBoost: number,
  alphaMul = 1,
  sizeMul = 1,
) {
  for (const p of list) {
    const drift = Math.sin(now * 0.002 + p.phase) * (0.12 + extraBoost)
    const bob = Math.sin(now * 0.0016 + p.phase * 1.3) * 1.1 * dt * 18
    const { sx, sy, zr, scale } = project(
      p.wx + drift,
      p.wy + bob,
      p.wz,
      cosA,
      sinA,
      m,
      fl,
    )
    if (sx < -80 || sx > cw + 80 || sy < -80 || sy > ch + 80) continue
    const s = p.w * scale * sizeMul
    const tw = 0.5 + 0.5 * Math.sin(now * 0.004 + p.phase)
    const a = p.a * (0.55 + tw * 0.45) * Math.min(1.35, scale) * alphaMul
    items.push({
      z: zr,
      draw: () => {
        g.save()
        g.globalCompositeOperation = 'lighter'
        g.fillStyle = `rgba(255,255,255,${a})`
        const hw = s * 0.5
        g.fillRect(sx - hw, sy - hw, s, s)
        g.restore()
      },
    })
  }
}

function tick(now: number) {
  if (!ctx || cw < 8 || ch < 8 || !layoutM) {
    raf = requestAnimationFrame(tick)
    return
  }
  const g = ctx
  const m = layoutM
  const dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 0.016
  lastT = now

  rotation += SCENE_ROTATION_RAD_PER_SEC * dt
  const cosA = Math.cos(rotation)
  const sinA = Math.sin(rotation)
  const fl = FOCAL_LENGTH_PX

  const hTarget = hoverSrc.value
  for (const s of photoSlots) {
    const tgt = hTarget === s.src ? 1 : 0
    s.hoverT += (tgt - s.hoverT) * Math.min(1, dt * HOVER_LERP_SPEED)
  }

  g.fillStyle = '#000000'
  g.fillRect(0, 0, cw, ch)

  drawBackgroundStars(now, dt)

  const items: DrawItem[] = []

  pushSparkDraws(items, diskParticles, g, cosA, sinA, m, fl, now, dt, 0.02, 0.92, 0.95)
  pushSparkDraws(items, treeParticles, g, cosA, sinA, m, fl, now, dt, 0.045, 1.42, 1.28)

  items.sort((a, b) => b.z - a.z)
  for (const it of items) it.draw()

  drawHeartTopper(g, m, cosA, sinA, fl, now)

  hitPhotos = []

  type PhotoDraw = {
    zr: number
    sx: number
    sy: number
    scale: number
    slot: PhotoSlot
    depthAlpha: number
    dispHalf: number
  }
  const photoLayer: PhotoDraw[] = []
  for (const slot of photoSlots) {
    const { sx, sy, zr, scale } = project(slot.wx, slot.wy, slot.wz, cosA, sinA, m, fl)
    const halfScr = slot.halfPx * scale
    const hoverT = slot.hoverT
    const dispHalf = halfScr * (1 + (HOVER_SCALE - 1) * hoverT)
    if (dispHalf < 1.5) continue
    const depthAlpha = Math.min(1, Math.max(0.38, 0.28 + scale * 0.92))
    photoLayer.push({ zr, sx, sy, scale, slot, depthAlpha, dispHalf })
  }
  photoLayer.sort((a, b) => b.zr - a.zr)
  for (const pd of photoLayer) {
    drawPolaroidScreen(
      g,
      pd.sx,
      pd.sy,
      pd.slot.halfPx * pd.scale,
      pd.slot.img,
      pd.slot.hoverT,
      pd.depthAlpha,
    )
    hitPhotos.push({
      sx: pd.sx,
      sy: pd.sy,
      half: pd.dispHalf,
      src: pd.slot.src,
      drawKey: pd.zr,
    })
  }
  hitPhotos.sort((a, b) => a.drawKey - b.drawKey)

  raf = requestAnimationFrame(tick)
}

function refreshEffectiveUrls() {
  effectivePhotoUrls = [...photoUrls.value]
}

function resize() {
  const el = wrapRef.value
  const c = canvasRef.value
  if (!el || !c) return

  const rect = el.getBoundingClientRect()
  let w = Math.round(rect.width)
  let h = Math.round(rect.height)
  if (w < 8 || h < 8) {
    w = el.clientWidth
    h = el.clientHeight
  }
  if (w < 8 || h < 8) {
    if (resizeRetryCount++ < RESIZE_RETRY_MAX) {
      requestAnimationFrame(() => resize())
    }
    return
  }
  resizeRetryCount = 0

  dpr = Math.min(window.devicePixelRatio || 1, 2)
  cw = w
  ch = h
  c.width = Math.floor(cw * dpr)
  c.height = Math.floor(ch * dpr)
  c.style.width = `${cw}px`
  c.style.height = `${ch}px`
  ctx = c.getContext('2d', { alpha: false })
  if (!ctx) return
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  refreshEffectiveUrls()
  rebuildStars()
  layoutScene(effectivePhotoUrls)
}

let resizeObs: ResizeObserver | null = null

async function bootstrap() {
  await nextTick()
  resize()
  await nextTick()
  requestAnimationFrame(() => resize())
  await prefetchSlotImages()
  lastT = 0
  cancelAnimationFrame(raf)
  raf = requestAnimationFrame(tick)
}

function pickHitPhoto(px: number, py: number): string | null {
  /* drawKey（zr）升序：数值小的更靠前、后绘制；先命中即最前排那张 */
  for (let i = 0; i < hitPhotos.length; i++) {
    const h = hitPhotos[i]!
    if (Math.abs(px - h.sx) <= h.half && Math.abs(py - h.sy) <= h.half) {
      return h.src
    }
  }
  return null
}

function onCanvasClick(ev: MouseEvent) {
  const c = canvasRef.value
  if (!c) return
  const r = c.getBoundingClientRect()
  const px = ev.clientX - r.left
  const py = ev.clientY - r.top
  const src = pickHitPhoto(px, py)
  if (src) openModal(src)
}

function onCanvasMove(ev: MouseEvent) {
  const c = canvasRef.value
  if (!c) return
  const rect = c.getBoundingClientRect()
  const px = ev.clientX - rect.left
  const py = ev.clientY - rect.top
  const hit = pickHitPhoto(px, py)
  hoverSrc.value = hit
  c.style.cursor = hit ? 'pointer' : 'default'
}

function onCanvasLeave() {
  hoverSrc.value = null
  const c = canvasRef.value
  if (c) c.style.cursor = 'default'
}

function openModal(src: string) {
  modalSrc.value = src
  commentDraft.value = ''
  modalOpen.value = true
  requestAnimationFrame(() => {
    modalVisible.value = true
  })
}

function closeModal() {
  modalVisible.value = false
  window.setTimeout(() => {
    if (!modalVisible.value) {
      modalOpen.value = false
      commentDraft.value = ''
    }
  }, 300)
}

function onCommentSend() {
  commentDraft.value = ''
}

function onModalKeydown(ev: KeyboardEvent) {
  if (ev.key === 'Escape' && modalOpen.value) {
    ev.preventDefault()
    ev.stopPropagation()
    closeModal()
  }
}

watch(photoUrls, async () => {
  refreshEffectiveUrls()
  layoutScene(effectivePhotoUrls)
  await prefetchSlotImages()
})

onMounted(async () => {
  applyParticleTier()
  window.addEventListener('keydown', onModalKeydown, true)
  await nextTick()
  resizeObs = new ResizeObserver(() => {
    resize()
    void prefetchSlotImages()
  })
  if (wrapRef.value) resizeObs.observe(wrapRef.value)
  await bootstrap()
})

onUnmounted(() => {
  window.removeEventListener('keydown', onModalKeydown, true)
  resizeObs?.disconnect()
  resizeObs = null
  cancelAnimationFrame(raf)
})
</script>

<template>
  <div
    ref="wrapRef"
    class="particle-wall"
    :class="{ 'particle-wall--immersive': variant === 'immersive' }"
  >
    <canvas
      ref="canvasRef"
      class="particle-wall-canvas"
      aria-label="粒子圣诞树照片场景"
      @click="onCanvasClick"
      @mousemove="onCanvasMove"
      @mouseleave="onCanvasLeave"
    />
    <Teleport to="body">
      <Transition name="pcw-modal">
        <div
          v-if="modalOpen"
          class="pcw-modal-backdrop"
          :class="{ 'is-visible': modalVisible }"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pcw-detail-title"
          @click.self="closeModal"
        >
          <div class="pcw-detail-card" @click.stop>
            <button
              type="button"
              class="pcw-detail-close"
              aria-label="关闭预览"
              @click="closeModal"
            >
              ✕
            </button>
            <div class="pcw-detail-split">
              <div class="pcw-detail-visual">
                <img class="pcw-detail-photo" :src="modalSrc" :alt="modalTitle" />
              </div>
              <aside class="pcw-detail-side">
                <div class="pcw-detail-brand">
                  <span class="pcw-detail-brand-icon" aria-hidden="true">◆</span>
                  <span class="pcw-detail-brand-text">精神印记</span>
                </div>
                <h2 id="pcw-detail-title" class="pcw-detail-title">{{ modalTitle }}</h2>
                <p v-if="modalCaption" class="pcw-detail-sub">{{ modalCaption }}</p>
                <div class="pcw-detail-comments">
                  <p class="pcw-detail-empty">暂无评论，快来抢沙发~</p>
                </div>
                <div class="pcw-detail-footer">
                  <span class="pcw-detail-foot-icon" aria-hidden="true">▢</span>
                  <input
                    v-model="commentDraft"
                    type="text"
                    class="pcw-detail-input"
                    placeholder="输入你的评论"
                    maxlength="500"
                    autocomplete="off"
                    @keydown.escape.stop="closeModal"
                  />
                  <button type="button" class="pcw-detail-send" @click="onCommentSend">
                    发送
                  </button>
                </div>
              </aside>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.particle-wall {
  position: relative;
  width: 100%;
  border-radius: 14px;
  overflow: hidden;
  background: #000;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.06);
}

.particle-wall:not(.particle-wall--immersive) {
  min-height: min(52vh, 520px);
}

.particle-wall--immersive {
  flex: 1;
  /* 避免父级 flex 首帧高度为 0 → canvas 读不到尺寸 */
  min-height: min(48vh, 500px);
  display: flex;
  flex-direction: column;
}

.particle-wall-canvas {
  display: block;
  width: 100%;
  height: min(52vh, 520px);
  min-height: 260px;
  cursor: default;
  touch-action: manipulation;
}

.particle-wall--immersive .particle-wall-canvas {
  flex: 1;
  height: auto;
  min-height: min(48vh, 500px);
}

.pcw-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 310000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: max(16px, env(safe-area-inset-top)) max(16px, env(safe-area-inset-right))
    max(16px, env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left));
  box-sizing: border-box;
  background: #000000;
  opacity: 0;
  transition: opacity 0.28s ease;
}

.pcw-modal-backdrop.is-visible {
  opacity: 1;
}

.pcw-detail-card {
  position: relative;
  width: min(1040px, 100%);
  max-height: min(88vh, 860px);
  border-radius: 18px;
  overflow: hidden;
  background: #0c0c0e;
  box-shadow:
    0 32px 100px rgba(0, 0, 0, 0.75),
    inset 0 1px 0 rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.08);
  transform: scale(0.96) translateY(8px);
  opacity: 0;
  transition:
    transform 0.32s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.28s ease;
}

.pcw-modal-backdrop.is-visible .pcw-detail-card {
  transform: scale(1) translateY(0);
  opacity: 1;
}

.pcw-detail-close {
  position: absolute;
  top: 14px;
  right: 14px;
  z-index: 2;
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: 50%;
  font-size: 18px;
  line-height: 1;
  color: rgba(248, 250, 252, 0.88);
  background: rgba(255, 255, 255, 0.08);
  cursor: pointer;
  transition:
    background 0.2s ease,
    color 0.2s ease;
}

.pcw-detail-close:hover {
  background: rgba(255, 255, 255, 0.14);
  color: #fff;
}

.pcw-detail-split {
  display: grid;
  grid-template-columns: 1fr 1fr;
  min-height: min(72vh, 640px);
  max-height: min(88vh, 860px);
}

.pcw-detail-visual {
  background: #050508;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 240px;
}

.pcw-detail-photo {
  width: 100%;
  height: 100%;
  max-height: min(88vh, 860px);
  object-fit: contain;
  display: block;
}

.pcw-detail-side {
  display: flex;
  flex-direction: column;
  padding: 52px 28px 22px 26px;
  box-sizing: border-box;
  background: linear-gradient(180deg, #101018 0%, #0a0a0f 100%);
  border-left: 1px solid rgba(255, 255, 255, 0.06);
  min-width: 0;
}

.pcw-detail-brand {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: rgba(199, 210, 254, 0.75);
  margin-bottom: 18px;
}

.pcw-detail-brand-icon {
  font-size: 11px;
  color: rgba(167, 139, 250, 0.9);
  transform: rotate(45deg);
  display: inline-block;
}

.pcw-detail-brand-text {
  letter-spacing: 0.06em;
}

.pcw-detail-title {
  margin: 0;
  font-size: clamp(1.35rem, 2.8vw, 1.75rem);
  font-weight: 800;
  color: #f8fafc;
  letter-spacing: -0.03em;
  line-height: 1.25;
}

.pcw-detail-sub {
  margin: 10px 0 0;
  font-size: 12px;
  line-height: 1.5;
  color: rgba(148, 163, 184, 0.75);
}

.pcw-detail-comments {
  flex: 1;
  min-height: 120px;
  margin-top: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.pcw-detail-empty {
  margin: 0;
  font-size: 13px;
  color: rgba(100, 116, 139, 0.85);
}

.pcw-detail-footer {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: auto;
  padding-top: 18px;
}

.pcw-detail-foot-icon {
  flex-shrink: 0;
  font-size: 14px;
  color: rgba(148, 163, 184, 0.45);
}

.pcw-detail-input {
  flex: 1;
  min-width: 0;
  height: 42px;
  padding: 0 14px;
  border-radius: 22px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(255, 255, 255, 0.05);
  color: #e2e8f0;
  font-size: 14px;
  outline: none;
  transition:
    border-color 0.2s ease,
    background 0.2s ease;
}

.pcw-detail-input::placeholder {
  color: rgba(148, 163, 184, 0.45);
}

.pcw-detail-input:focus {
  border-color: rgba(167, 139, 250, 0.35);
  background: rgba(255, 255, 255, 0.07);
}

.pcw-detail-send {
  flex-shrink: 0;
  height: 42px;
  padding: 0 18px;
  border: none;
  border-radius: 22px;
  font-size: 14px;
  font-weight: 600;
  color: rgba(226, 232, 240, 0.55);
  background: transparent;
  cursor: pointer;
  transition: color 0.2s ease;
}

.pcw-detail-send:hover {
  color: rgba(248, 250, 252, 0.95);
}

@media (max-width: 720px) {
  .pcw-detail-split {
    grid-template-columns: 1fr;
    min-height: unset;
    max-height: none;
  }

  .pcw-detail-visual {
    max-height: min(46vh, 360px);
  }

  .pcw-detail-side {
    border-left: none;
    border-top: 1px solid rgba(255, 255, 255, 0.06);
    padding: 22px 18px 18px;
    max-height: 46vh;
    overflow-y: auto;
  }

  .pcw-detail-comments {
    min-height: 72px;
    margin-top: 16px;
  }
}

.pcw-modal-enter-active,
.pcw-modal-leave-active {
  transition: opacity 0.28s ease;
}

.pcw-modal-enter-from,
.pcw-modal-leave-to {
  opacity: 0;
}
</style>
