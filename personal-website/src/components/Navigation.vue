<script setup lang="ts">
import { computed, inject, nextTick, onMounted, onUnmounted, ref, shallowRef, watch } from 'vue'
import { lenisKey, sectionJumpKey, visitorContextKey } from '../injectionKeys'

const visitor = inject(visitorContextKey, null)

/** 须与 App.vue 中 SECTION_ORDER、SCROLL_INDEX_BIAS 保持一致 */
const SECTION_ORDER = [
  '#home',
  '#education',
  '#projects',
  '#internship',
  '#portfolio',
  '#skills',
  '#contact',
] as const

function navSectionOrder(): readonly string[] {
  return SECTION_ORDER
}
const SCROLL_INDEX_BIAS = 96

const mobileOpen = ref(false)
const navScrolled = ref(false)
const activeId = ref('home')

const lenisRef = inject(lenisKey, shallowRef(null))
const jumpToSection = inject(sectionJumpKey, (href: string) => {
  document.querySelector(href)?.scrollIntoView({ behavior: 'auto', block: 'start' })
})

const linksBase = [
  { label: '首页', href: '#home' },
  { label: '教育', href: '#education' },
  { label: '项目', href: '#projects' },
  { label: '实习', href: '#internship' },
  { label: '关于我', href: '#portfolio' },
  { label: '技能', href: '#skills' },
  { label: '联系', href: '#contact' },
] as const

const links = computed(() => [...linksBase])

function scrollToHash(href: string) {
  jumpToSection(href)
}

function onNavLink(e: Event, href: string) {
  e.preventDefault()
  mobileOpen.value = false
  scrollToHash(href)
}

function onSwitchIdentity() {
  mobileOpen.value = false
  visitor?.reopenVisitorGate()
}

function isActive(href: string) {
  return activeId.value === href.replace('#', '')
}

/** 与键盘切换区块算法一致；避免 IO + Lenis/transform 导致尾屏仍高亮上一节 */
function pickActiveId(scrollY: number): string {
  const order = navSectionOrder()
  let idx = 0
  for (let i = 0; i < order.length; i++) {
    const el = document.querySelector(order[i]) as HTMLElement | null
    if (!el) continue
    if (scrollY + SCROLL_INDEX_BIAS >= el.offsetTop) idx = i
  }
  return order[idx].replace('#', '')
}

function syncActiveFromScroll() {
  const lenis = lenisRef.value
  const scrollY = lenis?.scroll ?? window.scrollY
  activeId.value = pickActiveId(scrollY)
}

let escapeHandler: ((ev: KeyboardEvent) => void) | null = null

function bindScrollState(lenis: NonNullable<typeof lenisRef.value>) {
  const onScroll = () => {
    navScrolled.value = lenis.scroll > 48
    syncActiveFromScroll()
  }
  onScroll()
  lenis.on('scroll', onScroll)
  return () => lenis.off('scroll', onScroll)
}

let unbindLenisScroll: (() => void) | null = null

function onResize() {
  syncActiveFromScroll()
}

watch(
  lenisRef,
  (lenis) => {
    unbindLenisScroll?.()
    unbindLenisScroll = null
    if (lenis) unbindLenisScroll = bindScrollState(lenis)
    nextTick(() => syncActiveFromScroll())
  },
  { immediate: true },
)

onMounted(() => {
  escapeHandler = (ev: KeyboardEvent) => {
    if (ev.key === 'Escape') mobileOpen.value = false
  }
  window.addEventListener('keydown', escapeHandler)
  window.addEventListener('resize', onResize, { passive: true })
  nextTick(() => syncActiveFromScroll())
})

onUnmounted(() => {
  if (escapeHandler) window.removeEventListener('keydown', escapeHandler)
  window.removeEventListener('resize', onResize)
  unbindLenisScroll?.()
})
</script>

<template>
  <nav class="nav" :class="{ 'nav--scrolled': navScrolled, 'nav--open': mobileOpen }">
    <div class="nav-inner">
      <ul class="nav-links">
        <li v-for="link in links" :key="link.href">
          <a
            :href="link.href"
            :class="{ 'is-active': isActive(link.href) }"
            @click="onNavLink($event, link.href)"
          >
            {{ link.label }}
          </a>
        </li>
        <li>
          <button
            type="button"
            class="nav-switch"
            title="返回登录页，重新选择 HR 或 朋友"
            @click="onSwitchIdentity"
          >
            切换身份
          </button>
        </li>
      </ul>

      <button
        type="button"
        class="nav-toggle"
        :aria-expanded="mobileOpen"
        aria-label="打开菜单"
        @click="mobileOpen = !mobileOpen"
      >
        <span :class="{ open: mobileOpen }"></span>
        <span :class="{ open: mobileOpen }"></span>
        <span :class="{ open: mobileOpen }"></span>
      </button>
    </div>

    <Transition name="mobile">
      <ul v-if="mobileOpen" class="mobile-links">
        <li v-for="link in links" :key="'m-' + link.href + link.label">
          <a
            :href="link.href"
            :class="{ 'is-active': isActive(link.href) }"
            @click="onNavLink($event, link.href)"
          >
            {{ link.label }}
          </a>
        </li>
        <li>
          <button
            type="button"
            class="nav-switch nav-switch--mobile"
            title="返回登录页，重新选择 HR 或 朋友"
            @click="onSwitchIdentity"
          >
            切换身份
          </button>
        </li>
      </ul>
    </Transition>
  </nav>
</template>

<style scoped>
.nav {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
  z-index: 100;
  padding-top: max(16px, env(safe-area-inset-top, 0px));
  padding-bottom: 16px;
  transition:
    background 0.35s var(--ease-smooth),
    backdrop-filter 0.35s var(--ease-smooth),
    box-shadow 0.35s var(--ease-smooth);
}

.nav--scrolled {
  background: rgba(10, 10, 14, 0.55);
  -webkit-backdrop-filter: blur(14px);
  backdrop-filter: blur(14px);
  box-shadow: 0 1px 0 rgba(255, 255, 255, 0.06);
  padding-top: max(14px, env(safe-area-inset-top, 0px));
  padding-bottom: 14px;
}

.nav-inner {
  width: 100%;
  max-width: none;
  margin: 0;
  padding-top: 0;
  padding-bottom: 0;
  padding-left: max(var(--container-padding), env(safe-area-inset-left, 0px));
  padding-right: max(var(--container-padding), env(safe-area-inset-right, 0px));
  display: flex;
  align-items: center;
  justify-content: flex-end;
  min-width: 0;
}

.nav-links {
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  list-style: none;
  min-width: 0;
}

.nav-links > li {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  margin: 0;
  padding: 0;
}

.nav-links a,
.nav-links .nav-switch {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  min-height: 2.25em;
  font-size: clamp(14px, 1.15vw, 17px);
  font-weight: var(--fw-semibold);
  line-height: 1.2;
  color: rgba(255, 255, 255, 0.88);
  padding: 8px 8px;
  text-shadow:
    0 1px 2px rgba(0, 0, 0, 0.85),
    0 0 20px rgba(0, 0, 0, 0.45);
  transition:
    color 0.25s var(--ease-smooth),
    transform 0.25s var(--ease-smooth);
  letter-spacing: 0.04em;
  white-space: nowrap;
}

.nav-links .nav-switch {
  margin: 0;
  font-family: inherit;
  background: none;
  border: none;
  cursor: pointer;
  -webkit-appearance: none;
  appearance: none;
}

.nav-links a::after,
.nav-links .nav-switch::after {
  content: '';
  position: absolute;
  left: 8px;
  right: 8px;
  bottom: 5px;
  width: auto;
  height: 2px;
  border-radius: 1px;
  background: rgba(255, 255, 255, 0.92);
  transform: scaleX(0);
  transform-origin: center;
  transition: transform 0.3s var(--ease-smooth);
}

.nav-links a:hover,
.nav-links .nav-switch:hover {
  color: #fff;
  transform: translateY(-1px);
}

.nav-links a.is-active {
  color: #fff;
}

.nav-links a.is-active::after {
  transform: scaleX(1);
}

.nav-links .nav-switch:hover::after {
  transform: scaleX(1);
}

.nav-toggle {
  display: none;
  flex-direction: column;
  justify-content: center;
  gap: 5px;
  padding: 10px;
  border-radius: var(--radius-sm);
  transition: background 0.2s ease;
}

.nav-toggle:hover {
  background: rgba(255, 255, 255, 0.08);
}

.nav-toggle span {
  width: 22px;
  height: 2px;
  background: rgba(255, 255, 255, 0.85);
  border-radius: 1px;
  transition:
    transform 0.3s var(--ease-smooth),
    opacity 0.25s ease,
    background 0.2s ease;
}

.nav-toggle span:nth-child(1).open {
  transform: translateY(7px) rotate(45deg);
}

.nav-toggle span:nth-child(2).open {
  opacity: 0;
  transform: scaleX(0);
}

.nav-toggle span:nth-child(3).open {
  transform: translateY(-7px) rotate(-45deg);
}

.mobile-links {
  list-style: none;
  padding: 20px var(--container-padding) max(24px, env(safe-area-inset-bottom, 0px));
  display: flex;
  flex-direction: column;
  gap: 4px;
  background: rgba(12, 12, 18, 0.92);
  -webkit-backdrop-filter: blur(16px);
  backdrop-filter: blur(16px);
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.mobile-links a {
  display: block;
  font-size: 17px;
  font-weight: var(--fw-semibold);
  color: rgba(255, 255, 255, 0.88);
  padding: 14px 10px;
  border-radius: var(--radius-sm);
  transition:
    color 0.2s ease,
    background 0.2s ease,
    padding-left 0.2s ease;
}

.mobile-links a:hover,
.mobile-links a.is-active {
  color: rgba(255, 255, 255, 0.95);
  background: rgba(255, 255, 255, 0.06);
  padding-left: 14px;
}

.mobile-links .nav-switch--mobile {
  display: block;
  width: 100%;
  font-size: 17px;
  font-weight: var(--fw-semibold);
  color: rgba(255, 255, 255, 0.88);
  padding: 14px 10px;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  font-family: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    color 0.2s ease,
    background 0.2s ease,
    padding-left 0.2s ease;
}

.mobile-links .nav-switch--mobile:hover {
  color: rgba(255, 255, 255, 0.95);
  background: rgba(255, 255, 255, 0.06);
  padding-left: 14px;
}

.mobile-enter-active,
.mobile-leave-active {
  transition:
    opacity 0.3s var(--ease-smooth),
    transform 0.35s var(--ease-smooth);
}

.mobile-enter-from,
.mobile-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

@media (min-width: 769px) {
  .nav-inner {
    overflow-x: auto;
    overflow-y: hidden;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: thin;
  }

  .nav-links {
    flex-wrap: nowrap;
    justify-content: flex-end;
  }
}

@media (max-width: 768px) {
  .nav-links {
    display: none;
  }
  .nav-toggle {
    display: flex;
    margin-right: max(0px, env(safe-area-inset-right, 0px));
  }
}
</style>
