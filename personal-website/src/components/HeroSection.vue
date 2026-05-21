<script setup lang="ts">
import { inject, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { gsap } from 'gsap'
import { publicUrl } from '@/utils/publicAsset'
import { sectionJumpKey } from '../injectionKeys'

const heroRef = ref<HTMLDivElement | null>(null)
const heroContentRef = ref<HTMLDivElement | null>(null)
const heroTiltRef = ref<HTMLDivElement | null>(null)
const heroCursorRef = ref<HTMLDivElement | null>(null)
const enableHeroCursor = ref(false)
const cursorInHero = ref(false)
const titleRef = ref<HTMLHeadingElement | null>(null)
const subtitleRef = ref<HTMLParagraphElement | null>(null)
const watermarkRef = ref<HTMLDivElement | null>(null)
const trailGroupRef = ref<HTMLDivElement | null>(null)
const heroVideoRef = ref<HTMLVideoElement | null>(null)

const jumpToSection = inject(sectionJumpKey, (href: string) => {
  document.querySelector(href)?.scrollIntoView({ behavior: 'auto', block: 'start' })
})

const TITLE_MAIN = "HELLO, I'M "
const TITLE_NAME = 'Hm'
const SUBTITLE_TEXT = '前端开发 · 测试 · 运维 / 河北'

const titleMainChars = TITLE_MAIN.split('')
const titleNameChars = TITLE_NAME.split('')
const subtitleChars = SUBTITLE_TEXT.split('')

let wmXTo: ((v: number) => void) | null = null
let wmYTo: ((v: number) => void) | null = null
let contentXTo: ((v: number) => void) | null = null
let contentYTo: ((v: number) => void) | null = null
let tiltXTo: ((v: number) => void) | null = null
let tiltYTo: ((v: number) => void) | null = null

let reduceMotion = false
let coarsePointer = false
let gsapCtx: gsap.Context | null = null
let reduceMoveHandler: ((e: MouseEvent) => void) | null = null

let magneticRaf = 0
let pendingMx = 0
let pendingMy = 0
let hasPendingMove = false

const watermarkRows = Array.from({ length: 14 }, (_, r) => r)

/** 3D 倾斜强度（度）：参照大屏简历式透视，光标在边缘时接近该最大值 */
const TILT_MAX_ROT_X = 17
const TILT_MAX_ROT_Y = 22

/** 磁吸影响半径（px），越大「整页滑动也有牵引感」越明显 */
const MAG_RADIUS = 380
/** 靠近标题区域时 extra gap（em） */
const MAX_GAP_EM = 0.2
/** 靠近副标题时的 extra gap */
const MAX_SUB_GAP_EM = 0.09
/** 位置/缩放平滑系数（越大跟手越快） */
const MAG_LERP = 0.38

/** 整块标题随视口光标方向微移（px），与 3D 倾斜叠加时略减避免过冲 */
const LEAN_MAX_X = 32
const LEAN_MAX_Y = 26

/** 每个字的平滑状态（避免逐帧 set 造成抖动与「鬼影」感） */
const magneticSmooth = new WeakMap<
  HTMLElement,
  { x: number; y: number; s: number; r: number }
>()

function setSpotVars(root: HTMLDivElement, mx: number, my: number) {
  root.style.setProperty('--mx', `${mx}px`)
  root.style.setProperty('--my', `${my}px`)
}

/** 相对屏幕中心归一化，整块文案向光标方向轻移（与单字磁吸叠加） */
function applyViewportLean(clientX: number, clientY: number) {
  if (!contentXTo || !contentYTo) return
  const vw = window.innerWidth || 1
  const vh = window.innerHeight || 1
  const nx = (clientX - vw / 2) / (vw / 2)
  const ny = (clientY - vh / 2) / (vh / 2)
  contentXTo(nx * LEAN_MAX_X)
  contentYTo(ny * LEAN_MAX_Y)
}

/** 整块标题绕 X/Y 轴透视倾斜，跟随光标（类似参考站点的「立体跟手」） */
function applyPerspectiveTilt(clientX: number, clientY: number) {
  if (!tiltXTo || !tiltYTo) return
  const vw = window.innerWidth || 1
  const vh = window.innerHeight || 1
  const nx = (clientX / vw - 0.5) * 2
  const ny = (clientY / vh - 0.5) * 2
  tiltXTo(-ny * TILT_MAX_ROT_X)
  tiltYTo(nx * TILT_MAX_ROT_Y)
}

function scrollToEducation() {
  jumpToSection('#education')
}

function charDisplay(ch: string) {
  return ch === ' ' ? '\u00a0' : ch
}

function collectMagneticElements(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>('.hero-char'))
}

function resetMagneticChars(root: HTMLElement) {
  const chars = collectMagneticElements(root)
  for (const el of chars) {
    magneticSmooth.delete(el)
    gsap.set(el, { x: 0, y: 0, scale: 1, rotation: 0, force3D: true })
  }
  root.style.setProperty('--hero-letter-gap', '0.035em')
  root.style.setProperty('--hero-sub-gap', '0.06em')
}

function applyMagnetic(root: HTMLDivElement, clientX: number, clientY: number) {
  const chars = collectMagneticElements(root)
  if (!chars.length) return

  const titleEl = titleRef.value
  const subEl = subtitleRef.value
  let spread = 0
  let subSpread = 0

  if (titleEl) {
    const tr = titleEl.getBoundingClientRect()
    const cx = tr.left + tr.width / 2
    const cy = tr.top + tr.height / 2
    const boxDist = Math.hypot(clientX - cx, clientY - cy)
    const spreadStart = Math.max(tr.width, tr.height) * 0.55 + 60
    let factor = Math.max(0, 1 - Math.min(1, boxDist / spreadStart))
    /** 指针在标题盒内：字间距拉得更开 */
    const insideTitle =
      clientX >= tr.left &&
      clientX <= tr.right &&
      clientY >= tr.top &&
      clientY <= tr.bottom
    if (insideTitle) factor = Math.min(1, factor + 0.35)
    spread = factor * MAX_GAP_EM
    root.style.setProperty('--hero-letter-gap', `${0.035 + spread}em`)
  }

  if (subEl) {
    const sr = subEl.getBoundingClientRect()
    const sDist = Math.hypot(
      clientX - (sr.left + sr.width / 2),
      clientY - (sr.top + sr.height / 2),
    )
    const sStart = Math.max(sr.width, sr.height) * 0.7 + 40
    let sf = Math.max(0, 1 - Math.min(1, sDist / sStart))
    const insideSub =
      clientX >= sr.left &&
      clientX <= sr.right &&
      clientY >= sr.top &&
      clientY <= sr.bottom
    if (insideSub) sf = Math.min(1, sf + 0.25)
    subSpread = sf * MAX_SUB_GAP_EM
    root.style.setProperty('--hero-sub-gap', `${0.06 + subSpread}em`)
  }

  for (const el of chars) {
    const r = el.getBoundingClientRect()
    const cx = r.left + r.width / 2
    const cy = r.top + r.height / 2
    let dx = clientX - cx
    let dy = clientY - cy
    const dist = Math.hypot(dx, dy) || 1
    /** 边缘衰减略放慢，光标远处仍有轻微牵引 */
    const t = Math.pow(Math.max(0, 1 - dist / MAG_RADIUS), 1.25)
    dx /= dist
    dy /= dist
    const pull = 16 * t
    const scale = 1 + 0.2 * t
    const rot = Math.atan2(dy, dx) * (180 / Math.PI) * 0.08 * t

    const targetX = dx * pull
    const targetY = dy * pull
    const targetS = scale
    const targetR = rot

    let prev = magneticSmooth.get(el)
    if (!prev) {
      prev = { x: 0, y: 0, s: 1, r: 0 }
      magneticSmooth.set(el, prev)
    }
    prev.x += (targetX - prev.x) * MAG_LERP
    prev.y += (targetY - prev.y) * MAG_LERP
    prev.s += (targetS - prev.s) * MAG_LERP
    prev.r += (targetR - prev.r) * MAG_LERP

    gsap.set(el, {
      x: prev.x,
      y: prev.y,
      scale: prev.s,
      rotation: prev.r,
      force3D: true,
    })
  }
}

function flushMagnetic(root: HTMLDivElement) {
  hasPendingMove = false
  magneticRaf = 0
  applyMagnetic(root, pendingMx, pendingMy)
}

function queueMagnetic(root: HTMLDivElement, clientX: number, clientY: number) {
  pendingMx = clientX
  pendingMy = clientY
  hasPendingMove = true
  if (!magneticRaf) {
    magneticRaf = requestAnimationFrame(() => {
      magneticRaf = 0
      if (hasPendingMove) flushMagnetic(root)
    })
  }
}

function onMove(e: MouseEvent) {
  if (reduceMotion || coarsePointer) return
  const root = heroRef.value
  if (!root) return

  applyViewportLean(e.clientX, e.clientY)
  applyPerspectiveTilt(e.clientX, e.clientY)

  if (enableHeroCursor.value && heroCursorRef.value) {
    cursorInHero.value = true
    heroCursorRef.value.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) translate(-50%, -50%)`
  }

  if (!wmXTo || !wmYTo) {
    queueMagnetic(root, e.clientX, e.clientY)
    return
  }

  const r = root.getBoundingClientRect()
  const mx = e.clientX - r.left
  const my = e.clientY - r.top
  setSpotVars(root, mx, my)

  const cx = r.left + r.width / 2
  const cy = r.top + r.height / 2
  const rdx = e.clientX - cx
  const rdy = e.clientY - cy

  wmXTo(rdx * 0.018)
  wmYTo(rdy * 0.018)

  queueMagnetic(root, e.clientX, e.clientY)

  const dots = trailGroupRef.value?.querySelectorAll<HTMLElement>('.hero-trail-dot')
  if (dots?.length) {
    dots.forEach((dot, i) => {
      gsap.to(dot, {
        x: mx,
        y: my,
        duration: 0.11 + i * 0.042,
        ease: 'power2.out',
        overwrite: 'auto',
      })
    })
  }
}

function onLeave() {
  const root = heroRef.value
  if (!root || reduceMotion) return
  cursorInHero.value = false
  const r = root.getBoundingClientRect()
  setSpotVars(root, r.width / 2, r.height / 2)
  wmXTo?.(0)
  wmYTo?.(0)
  contentXTo?.(0)
  contentYTo?.(0)
  tiltXTo?.(0)
  tiltYTo?.(0)
  resetMagneticChars(root)

  const dots = trailGroupRef.value?.querySelectorAll<HTMLElement>('.hero-trail-dot')
  const cx = r.width / 2
  const cy = r.height / 2
  dots?.forEach((dot, i) => {
    gsap.to(dot, {
      x: cx,
      y: cy,
      duration: 0.35 + i * 0.04,
      ease: 'power2.out',
      overwrite: 'auto',
    })
  })
}

onMounted(() => {
  reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  coarsePointer = window.matchMedia('(pointer: coarse)').matches
  enableHeroCursor.value = !reduceMotion && !coarsePointer

  nextTick(() => {
    const root = heroRef.value
    const wm = watermarkRef.value
    if (!root || !titleRef.value || !subtitleRef.value) return

    root.style.setProperty('--hero-letter-gap', '0.035em')
    root.style.setProperty('--hero-sub-gap', '0.06em')

    if (wm) gsap.set(wm, { x: 0, y: 0, force3D: true })

    const r = root.getBoundingClientRect()
    setSpotVars(root, r.width / 2, r.height / 2)

    const dots = trailGroupRef.value?.querySelectorAll<HTMLElement>('.hero-trail-dot')
    dots?.forEach((dot) => {
      gsap.set(dot, { x: r.width / 2, y: r.height / 2 })
    })

    const chars = collectMagneticElements(root)
    gsap.set(chars, { x: 0, y: 0, scale: 1, force3D: true })

    heroVideoRef.value?.play?.().catch(() => {
      /* 部分浏览器需用户手势后才播放，忽略即可 */
    })

    if (reduceMotion || coarsePointer) {
      reduceMoveHandler = (e: MouseEvent) => {
        const rect = root.getBoundingClientRect()
        setSpotVars(root, e.clientX - rect.left, e.clientY - rect.top)
      }
      root.addEventListener('mousemove', reduceMoveHandler, { passive: true })
      return
    }

    gsapCtx = gsap.context(() => {
      const hc = heroContentRef.value
      const tilt = heroTiltRef.value
      if (hc) {
        gsap.set(hc, { x: 0, y: 0, force3D: true })
        contentXTo = gsap.quickTo(hc, 'x', { duration: 0.38, ease: 'power3.out' })
        contentYTo = gsap.quickTo(hc, 'y', { duration: 0.38, ease: 'power3.out' })
      }
      if (tilt) {
        gsap.set(tilt, {
          rotationX: 0,
          rotationY: 0,
          transformPerspective: 1300,
          transformOrigin: '50% 50%',
          force3D: true,
        })
        tiltXTo = gsap.quickTo(tilt, 'rotationX', { duration: 0.45, ease: 'power3.out' })
        tiltYTo = gsap.quickTo(tilt, 'rotationY', { duration: 0.45, ease: 'power3.out' })
      }
      if (wm) {
        wmXTo = gsap.quickTo(wm, 'x', { duration: 0.45, ease: 'power3.out' })
        wmYTo = gsap.quickTo(wm, 'y', { duration: 0.45, ease: 'power3.out' })
      }
    }, root)

    root.addEventListener('mousemove', onMove, { passive: true })
    root.addEventListener('mouseleave', onLeave, { passive: true })
  })
})

onUnmounted(() => {
  if (magneticRaf) cancelAnimationFrame(magneticRaf)
  const root = heroRef.value
  if (root && reduceMoveHandler) {
    root.removeEventListener('mousemove', reduceMoveHandler)
    reduceMoveHandler = null
  }
  if (root) {
    root.removeEventListener('mousemove', onMove)
    root.removeEventListener('mouseleave', onLeave)
  }
  gsapCtx?.revert()
  gsapCtx = null
})
</script>

<template>
  <section
    id="home"
    ref="heroRef"
    class="hero"
    :class="{ 'hero--reduce': reduceMotion, 'hero--fancy-cursor': enableHeroCursor }"
    style="--mx: 50%; --my: 50%"
  >
    <div class="hero-bg">
      <video
        ref="heroVideoRef"
        class="hero-video"
        :src="publicUrl('rr1.mp4')"
        autoplay
        muted
        loop
        playsinline
        preload="auto"
        aria-hidden="true"
        tabindex="-1"
      ></video>
      <div class="hero-bg-brighten" aria-hidden="true" />
    </div>

    <div ref="watermarkRef" class="hero-watermark" aria-hidden="true">
      <div
        v-for="row in watermarkRows"
        :key="row"
        class="hero-watermark-row"
        :style="{ '--w-row': String(row) }"
      >
        <span
          v-for="c in 10"
          :key="c"
          class="hero-watermark-cell"
          :style="{ '--w-skew': `${((row + c) % 5) - 2}deg` }"
        >
          Hm · Frontend · HELLO
        </span>
      </div>
    </div>

    <div class="hero-spot-overlay" aria-hidden="true" />

    <div ref="trailGroupRef" class="hero-trail" aria-hidden="true">
      <span v-for="n in 6" :key="n" class="hero-trail-dot" />
    </div>

    <div ref="heroContentRef" class="hero-content">
      <div class="hero-perspective">
        <div ref="heroTiltRef" class="hero-tilt-inner">
          <h1 ref="titleRef" class="hero-title">
            <span class="hero-title-inner">
              <span class="hero-title-chunk hero-title-chunk--main">
                <span
                  v-for="(c, i) in titleMainChars"
                  :key="'m' + i"
                  class="hero-char hero-char--title"
                >{{ charDisplay(c) }}</span>
              </span>
              <span class="hero-title-chunk hero-title-chunk--name">
                <span
                  v-for="(c, i) in titleNameChars"
                  :key="'n' + i"
                  class="hero-char hero-char--title hero-char--name"
                >{{ charDisplay(c) }}</span>
              </span>
            </span>
          </h1>
          <p ref="subtitleRef" class="hero-subtitle">
            <span class="hero-subtitle-inner">
              <span
                v-for="(c, i) in subtitleChars"
                :key="'s' + i"
                class="hero-char hero-char--sub"
              >{{ charDisplay(c) }}</span>
            </span>
          </p>
        </div>
      </div>
    </div>

    <div
      v-if="enableHeroCursor"
      ref="heroCursorRef"
      class="hero-cursor"
      :class="{ 'hero-cursor--hidden': !cursorInHero }"
      aria-hidden="true"
    >
      <span class="hero-cursor-dot" />
    </div>

    <button type="button" class="hero-scroll" @click="scrollToEducation">
      <span class="hero-scroll-text">移动鼠标体验透视 · 向下滚动查看更多</span>
      <span class="hero-scroll-line" aria-hidden="true"></span>
    </button>
  </section>
</template>

<style scoped>
.hero {
  --mx: 50%;
  --my: 50%;
  --hero-letter-gap: 0.035em;
  --hero-sub-gap: 0.06em;
  position: relative;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  background: #000;
  min-height: 100vh;
  min-height: 100svh;
  padding-top: env(safe-area-inset-top, 0px);
  padding-right: env(safe-area-inset-right, 0px);
  padding-bottom: env(safe-area-inset-bottom, 0px);
  padding-left: env(safe-area-inset-left, 0px);
  isolation: isolate;
}

.hero--fancy-cursor {
  cursor: none;
}

.hero--fancy-cursor .hero-scroll {
  cursor: pointer;
}

.hero-bg {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  inset: 0;
  z-index: 0;
  overflow: hidden;
}

.hero-bg-brighten {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.07) 0%,
    rgba(255, 255, 255, 0.02) 45%,
    rgba(0, 0, 0, 0.06) 100%
  );
  mix-blend-mode: screen;
}

.hero-video {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  inset: 0;
  width: 100%;
  height: 100%;
  min-width: 100%;
  min-height: 100%;
  max-width: none;
  border: none;
  pointer-events: none;
  object-fit: cover;
  object-position: center;
  filter: brightness(1.12) contrast(1.04) saturate(1.05);
}

.hero-watermark {
  position: absolute;
  inset: -12%;
  z-index: 1;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  pointer-events: none;
  user-select: none;
  opacity: 0.18;
  will-change: transform;
}

.hero-watermark-row {
  display: flex;
  flex-wrap: nowrap;
  gap: clamp(2rem, 6vw, 4.5rem);
  white-space: nowrap;
  transform: translateX(calc(var(--w-row, 0) * -2.8%)) rotate(calc(-1.2deg + (var(--w-row, 0) * 0.15deg)));
}

.hero-watermark-cell {
  font-size: clamp(11px, 1.4vw, 13px);
  font-weight: 600;
  letter-spacing: 0.35em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.22);
  transform: skewX(calc(var(--w-skew, 0deg) * 0.35));
  filter: blur(0.45px);
}

.hero-spot-overlay {
  position: absolute;
  inset: 0;
  z-index: 2;
  pointer-events: none;
  background: rgba(0, 0, 0, 0.12);
  -webkit-mask-image: radial-gradient(
    circle 180px at var(--mx) var(--my),
    transparent 0,
    transparent 120px,
    black 200px
  );
  mask-image: radial-gradient(
    circle 180px at var(--mx) var(--my),
    transparent 0,
    transparent 120px,
    black 200px
  );
  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;
}

.hero-trail {
  position: absolute;
  inset: 0;
  z-index: 2;
  pointer-events: none;
  overflow: visible;
}

.hero-trail-dot {
  position: absolute;
  left: 0;
  top: 0;
  width: 7px;
  height: 7px;
  margin: -3.5px 0 0 -3.5px;
  border-radius: 50%;
  background: radial-gradient(circle at 30% 30%, rgba(255, 255, 255, 0.95), rgba(255, 255, 255, 0.15));
  box-shadow: 0 0 14px rgba(255, 255, 255, 0.25);
  opacity: 0.55;
  will-change: transform;
}

.hero-trail-dot:nth-child(1) {
  opacity: 0.88;
  width: 8px;
  height: 8px;
  margin: -4px 0 0 -4px;
}
.hero-trail-dot:nth-child(2) {
  opacity: 0.72;
}
.hero-trail-dot:nth-child(3) {
  opacity: 0.56;
}
.hero-trail-dot:nth-child(4) {
  opacity: 0.42;
}
.hero-trail-dot:nth-child(5) {
  opacity: 0.28;
}
.hero-trail-dot:nth-child(6) {
  opacity: 0.18;
  width: 5px;
  height: 5px;
  margin: -2.5px 0 0 -2.5px;
}

.hero-content {
  position: relative;
  z-index: 3;
  width: 100%;
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  padding: 0 clamp(16px, 5vw, 48px);
  text-align: center;
  pointer-events: none;
  will-change: transform;
}

.hero-perspective {
  perspective: min(1300px, 92vw);
  perspective-origin: 50% 42%;
}

.hero-tilt-inner {
  transform-style: preserve-3d;
  will-change: transform;
  backface-visibility: hidden;
}

.hero-cursor {
  position: fixed;
  left: 0;
  top: 0;
  width: 48px;
  height: 48px;
  margin: 0;
  padding: 0;
  border-radius: 50%;
  pointer-events: none;
  z-index: 200;
  transform: translate3d(-9999px, -9999px, 0);
  transition: opacity 0.22s ease;
  opacity: 1;
  box-sizing: border-box;
  /* 透明底 + 细环：深色背景上不显「黑坨」，仍保留落点感 */
  background: transparent;
  border: 1.5px solid rgba(255, 255, 255, 0.82);
  box-shadow:
    0 0 0 1px rgba(0, 0, 0, 0.2),
    0 0 28px rgba(255, 255, 255, 0.12);
}

.hero-cursor--hidden {
  opacity: 0;
}

.hero-cursor-dot {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 4px;
  height: 4px;
  margin: -2px 0 0 -2px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.95);
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.25);
}

.hero-title {
  margin: 0 0 0.55rem;
  max-width: 100%;
  user-select: none;
  -webkit-user-select: none;
}

.hero-title-inner {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: center;
  row-gap: 0.12em;
}

.hero-title-chunk {
  display: inline-flex;
  flex-wrap: nowrap;
  align-items: baseline;
  gap: var(--hero-letter-gap);
  transition: gap 0.35s var(--ease-smooth);
}

.hero-title-chunk--main {
  margin-right: 0.16em;
}

.hero-char {
  display: inline-block;
  transform-origin: center center;
  will-change: transform;
  backface-visibility: hidden;
  -webkit-font-smoothing: antialiased;
}

.hero-char--title {
  font-family:
    'Inter',
    var(--font-sans),
    -apple-system,
    BlinkMacSystemFont,
    sans-serif;
  font-size: clamp(2.1rem, 7.5vw, 4.75rem);
  font-weight: 800;
  line-height: 1.05;
  letter-spacing: -0.03em;
  color: #fff;
  /* 单层阴影，减轻缩放时的「鬼影」 */
  text-shadow: 0 3px 14px rgba(0, 0, 0, 0.55);
}

.hero-char--name {
  font-style: italic;
  font-weight: 800;
  letter-spacing: -0.02em;
  /* 不用 background-clip 渐变 + transform，避免字体重影 */
  color: #ffffff;
  text-shadow:
    0 0 36px rgba(147, 197, 253, 0.55),
    0 3px 14px rgba(0, 0, 0, 0.45);
}

.hero-subtitle {
  margin: 0;
  user-select: none;
  -webkit-user-select: none;
}

.hero-subtitle-inner {
  display: inline-flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--hero-sub-gap);
  row-gap: 0.15em;
  transition: gap 0.35s var(--ease-smooth);
}

.hero-char--sub {
  font-family: 'Inter', var(--font-sans), sans-serif;
  font-size: clamp(0.8rem, 2vw, 1rem);
  font-weight: 300;
  line-height: 1.65;
  letter-spacing: 0.04em;
  color: rgba(255, 255, 255, 0.92);
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.45);
}

.hero-scroll {
  position: absolute;
  bottom: max(28px, env(safe-area-inset-bottom, 0px));
  left: 50%;
  transform: translateX(-50%);
  z-index: 4;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 10px 20px;
  background: transparent;
  border: none;
  cursor: pointer;
  color: rgba(255, 255, 255, 0.38);
  pointer-events: auto;
  user-select: none;
  -webkit-user-select: none;
  transition:
    color 0.3s var(--ease-smooth),
    transform 0.3s var(--ease-smooth);
}

.hero-scroll:hover,
.hero-scroll:focus-visible {
  color: rgba(255, 255, 255, 0.85);
  transform: translateX(-50%) translateY(2px);
}

.hero-scroll:focus-visible {
  outline: 2px solid rgba(255, 255, 255, 0.45);
  outline-offset: 6px;
  border-radius: var(--radius-sm);
}

.hero-scroll-text {
  font-size: 11px;
  letter-spacing: 0.12em;
  animation: float-label 2.4s ease-in-out infinite;
}

.hero-scroll-line {
  width: 1px;
  height: 36px;
  background: linear-gradient(to bottom, rgba(255, 255, 255, 0.45), transparent);
  animation: line-pulse 2.4s ease-in-out infinite;
}

@keyframes float-label {
  0%,
  100% {
    transform: translateY(0);
    opacity: 0.55;
  }
  50% {
    transform: translateY(4px);
    opacity: 1;
  }
}

@keyframes line-pulse {
  0%,
  100% {
    transform: scaleY(0.85);
    opacity: 0.35;
  }
  50% {
    transform: scaleY(1);
    opacity: 0.85;
  }
}

.hero--reduce .hero-watermark {
  opacity: 0.12;
}

.hero--reduce .hero-spot-overlay {
  opacity: 0.35;
}

@media (prefers-reduced-motion: reduce) {
  .hero-scroll-text,
  .hero-scroll-line {
    animation: none;
  }

  .hero-title-chunk {
    gap: 0.035em;
  }

  .hero-subtitle-inner {
    gap: 0.06em;
  }
}

@media (max-width: 768px) {
  .hero-title-inner {
    flex-direction: column;
    align-items: center;
  }

  .hero-title-chunk--main {
    margin-right: 0;
  }
}
</style>
