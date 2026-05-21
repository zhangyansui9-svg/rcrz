<script setup lang="ts">
import {
  computed,
  defineAsyncComponent,
  nextTick,
  onMounted,
  onUnmounted,
  provide,
  ref,
  shallowRef,
  watch,
  type Ref,
} from 'vue'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

import HeroSection from './components/HeroSection.vue'
import Navigation from './components/Navigation.vue'
import VisitorGate from './components/VisitorGate.vue'

const EducationSection = defineAsyncComponent(() => import('./components/EducationSection.vue'))
const ProjectsSection = defineAsyncComponent(() => import('./components/ProjectsSection.vue'))
const InternshipSection = defineAsyncComponent(() => import('./components/InternshipSection.vue'))
const PortfolioSection = defineAsyncComponent(() => import('./components/PortfolioSection.vue'))
const SkillsSection = defineAsyncComponent(() => import('./components/SkillsSection.vue'))
const ContactSection = defineAsyncComponent(() => import('./components/ContactSection.vue'))
const FriendEntry = defineAsyncComponent(() => import('./components/FriendEntry.vue'))
const FootprintsStoriesModal = defineAsyncComponent(
  () => import('./components/FootprintsStoriesModal.vue'),
)
import { footprintsModalOpenKey, lenisKey, sectionJumpKey, visitorContextKey } from './injectionKeys'
import {
  clearVisitorSession,
  loadVisitorSession,
  saveVisitorSession,
  type VisitorSession,
} from './visitorStorage'

gsap.registerPlugin(ScrollTrigger)

/** 全页锚点顺序（键盘 J/K 等）；朋友专属区块待重新设计后再接入 */
const SECTION_ORDER = [
  '#home',
  '#education',
  '#projects',
  '#internship',
  '#portfolio',
  '#skills',
  '#contact',
] as const

/**
 * 锚点/Lenis 滚动附加偏移（px）。
 * 全屏背景区块若使用负偏移（为顶栏留白），视口顶部会露出上一屏的一条——故保持 0；
 * 导航为 fixed 叠在内容上，无需通过滚动偏移避让。
 */
const NAV_OFFSET = 0
const SCROLL_INDEX_BIAS = 96

/** 各锚点区块 offsetTop 缓存，避免键盘切换时反复 querySelector */
const sectionOffsets = ref<number[]>([])

function rebuildSectionOffsets() {
  if (typeof document === 'undefined') return
  const tops: number[] = []
  for (const sel of SECTION_ORDER) {
    const el = document.querySelector(sel) as HTMLElement | null
    tops.push(el ? el.offsetTop : 0)
  }
  sectionOffsets.value = tops
}

const lenisRef = shallowRef<Lenis | null>(null)
provide(lenisKey, lenisRef)

const initialVisitor = typeof window !== 'undefined' ? loadVisitorSession() : null
const visitorSession: Ref<VisitorSession | null> = ref(initialVisitor)
/** 与 visitorSession 同步：有会话即进入主站，避免状态分叉再次误显示来访页 */
const showVisitorGate = computed(() => !visitorSession.value)
/** 朋友与 HR 分流：朋友只看独立仪表盘，不进入长页简历 */
const isFriendSession = computed(() => visitorSession.value?.role === 'friend')

const footprintsModalOpen = ref(false)
provide(footprintsModalOpenKey, footprintsModalOpen)

watch(isFriendSession, (friend) => {
  if (!friend) footprintsModalOpen.value = false
})

function getSectionOrder(): readonly string[] {
  return SECTION_ORDER
}

function completeVisitor(s: VisitorSession) {
  saveVisitorSession(s)
  visitorSession.value = s
  nextTick(() => {
    ScrollTrigger.refresh()
    rebuildSectionOffsets()
    lenisRef.value?.scrollTo(0, { immediate: true, force: true })
    lenisRef.value?.start()
  })
}

function reopenVisitorGate() {
  clearVisitorSession()
  visitorSession.value = null
  lenisRef.value?.stop()
  lenisRef.value?.scrollTo(0, { immediate: true, force: true })
}

provide(visitorContextKey, {
  session: visitorSession,
  showVisitorGate,
  completeVisitor,
  reopenVisitorGate,
})

watch(
  [showVisitorGate, visitorSession],
  () => {
    const lenis = lenisRef.value
    if (!lenis) return
    const pauseLenis = showVisitorGate.value || visitorSession.value?.role === 'friend'
    if (pauseLenis) lenis.stop()
    else lenis.start()
  },
  { deep: true },
)

function flashJumpCue() {
  if (typeof window === 'undefined') return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const html = document.documentElement
  html.classList.remove('section-jump-flash')
  requestAnimationFrame(() => {
    html.classList.add('section-jump-flash')
    window.setTimeout(() => html.classList.remove('section-jump-flash'), 340)
  })
}

function getSectionIndexForScroll(scrollY: number): number {
  if (!sectionOffsets.value.length) rebuildSectionOffsets()
  const tops = sectionOffsets.value
  const orderLen = SECTION_ORDER.length
  let idx = 0
  for (let i = 0; i < orderLen; i++) {
    const top = tops[i]
    if (top === undefined) continue
    if (scrollY + SCROLL_INDEX_BIAS >= top) idx = i
  }
  return idx
}

function jumpToSection(href: string) {
  flashJumpCue()
  const lenis = lenisRef.value
  if (lenis) {
    lenis.scrollTo(href, {
      offset: NAV_OFFSET,
      immediate: true,
      force: true,
    })
  } else {
    document.querySelector(href)?.scrollIntoView({ behavior: 'auto', block: 'start' })
  }

  requestAnimationFrame(() => {
    ScrollTrigger.refresh()
    rebuildSectionOffsets()
    const section = document.querySelector(href) as HTMLElement | null
    if (section) {
      section.setAttribute('tabindex', '-1')
      section.focus({ preventScroll: true })
    }
  })
}

provide(sectionJumpKey, jumpToSection)

let tickerRaf: ((time: number) => void) | null = null

function onResize() {
  ScrollTrigger.refresh()
  rebuildSectionOffsets()
}

function onDocKeydown(e: KeyboardEvent) {
  if (e.metaKey || e.ctrlKey || e.altKey) return
  const t = e.target as HTMLElement | null
  if (t?.closest?.('input, textarea, select, [contenteditable="true"]')) return
  if (showVisitorGate.value) return
  if (visitorSession.value?.role === 'friend') return

  const lenis = lenisRef.value
  const scrollY = lenis?.scroll ?? window.scrollY

  if (e.key === 'Home') {
    e.preventDefault()
    jumpToSection('#home')
    return
  }
  if (e.key === 'End') {
    e.preventDefault()
    jumpToSection('#contact')
    return
  }

  let dir = 0
  if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === 'j' || e.key === 'J') dir = 1
  else if (e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === 'k' || e.key === 'K') dir = -1
  else return

  e.preventDefault()
  const order = getSectionOrder()
  const cur = getSectionIndexForScroll(scrollY)
  const next = Math.max(0, Math.min(order.length - 1, cur + dir))
  jumpToSection(order[next])
}

function syncInitialScroll(lenis: Lenis) {
  /** Lenis 接管滚动后需同步一次位置，否则易出现还原滚动 / hash 与视觉不一致，首屏看不到 #home */
  const apply = () => {
    const hash = window.location.hash
    let target = hash && hash.length > 1 ? hash : null
    /** 旧版「朋友天地」锚点已移除，避免死链 */
    if (target === '#friends') target = '#home'
    const el = target ? document.querySelector(target) : null
    if (el instanceof HTMLElement && target) {
      lenis.scrollTo(target, {
        offset: NAV_OFFSET,
        immediate: true,
        force: true,
      })
    } else {
      lenis.scrollTo(0, { immediate: true, force: true })
    }
    ScrollTrigger.refresh()
    rebuildSectionOffsets()
  }
  requestAnimationFrame(() => {
    requestAnimationFrame(apply)
  })
}

let lenisScrollCoalesce = 0
function onLenisScrollForOffsets() {
  if (lenisScrollCoalesce) return
  lenisScrollCoalesce = requestAnimationFrame(() => {
    lenisScrollCoalesce = 0
    rebuildSectionOffsets()
  })
}

onMounted(() => {
  const lenis = new Lenis({
    duration: 1.15,
    easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    wheelMultiplier: 1,
    touchMultiplier: 1.85,
    syncTouch: true,
    syncTouchLerp: 0.075,
  })

  lenisRef.value = lenis
  lenis.on('scroll', ScrollTrigger.update)
  lenis.on('scroll', onLenisScrollForOffsets)

  tickerRaf = (time: number) => {
    lenis.raf(time * 1000)
  }
  gsap.ticker.add(tickerRaf)
  gsap.ticker.lagSmoothing(0)

  syncInitialScroll(lenis)

  if (showVisitorGate.value || visitorSession.value?.role === 'friend') lenis.stop()

  window.addEventListener('resize', onResize, { passive: true })
  document.addEventListener('keydown', onDocKeydown)
})

onUnmounted(() => {
  const lenis = lenisRef.value
  if (lenis) {
    lenis.off('scroll', onLenisScrollForOffsets)
  }
  if (lenisScrollCoalesce) {
    cancelAnimationFrame(lenisScrollCoalesce)
    lenisScrollCoalesce = 0
  }
  window.removeEventListener('resize', onResize)
  document.removeEventListener('keydown', onDocKeydown)
  if (tickerRaf) {
    gsap.ticker.remove(tickerRaf)
    tickerRaf = null
  }
  lenisRef.value?.destroy()
  lenisRef.value = null
})
</script>

<template>
  <div class="app">
    <VisitorGate v-if="showVisitorGate" />
    <FriendEntry v-else-if="isFriendSession" />
    <FootprintsStoriesModal v-if="isFriendSession" v-model="footprintsModalOpen" />
    <template v-else>
      <p id="section-jump-hint" class="sr-only">
        快捷键：上下方向键、J/K、PageUp/PageDown 切换区块；Home 回顶部；End 至页尾。
      </p>
      <Navigation />
      <main aria-describedby="section-jump-hint">
        <HeroSection />
        <EducationSection />
        <ProjectsSection />
        <InternshipSection />
        <PortfolioSection />
        <SkillsSection />
        <ContactSection />
      </main>
    </template>
  </div>
</template>

<style>
.app {
  position: relative;
  width: 100%;
  max-width: 100%;
  min-width: 0;
  overflow-x: hidden;
  background: var(--bg-primary);
  min-height: 100vh;
  min-height: 100dvh;
}

main {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 100%;
  min-width: 0;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
</style>
