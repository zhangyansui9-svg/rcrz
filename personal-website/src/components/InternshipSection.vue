<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { publicUrl } from '@/utils/publicAsset'

const sectionBg = `url("${publicUrl('sishithree.png')}")`
const sectionRef = ref<HTMLDivElement | null>(null)
const flippedKey = ref<string | null>(null)
const useTapFlip = ref(false)

function cardKey(company: string, role: string) {
  return `${company}::${role}`
}

function prefersClickFlip(): boolean {
  return useTapFlip.value
}

function onInternCardClick(company: string, role: string) {
  if (!prefersClickFlip()) return
  const k = cardKey(company, role)
  flippedKey.value = flippedKey.value === k ? null : k
}

function onInternFlipBlur(company: string, role: string, e: FocusEvent) {
  const root = e.currentTarget as HTMLElement
  const next = e.relatedTarget as Node | null
  if (next && root.contains(next)) return
  const k = cardKey(company, role)
  if (flippedKey.value === k) flippedKey.value = null
}

function onInternFlipEscape(company: string, role: string) {
  const k = cardKey(company, role)
  if (flippedKey.value === k) flippedKey.value = null
}

const internships = [
  {
    company: '互联网实战有限公司',
    role: '前端开发（回声英语后台管理系统）',
    period: '2026.03 - 2026.04',
    desc:
      '参与企业级后台建设：在 Vue3 + TypeScript + Element Plus 技术栈下交付用户与课程、数据看板、学分体系等模块；推进接口规范与工程化实践，提升协作与线上稳定性。',
  },
]

onMounted(() => {
  useTapFlip.value =
    typeof window !== 'undefined' && window.matchMedia('(hover: none)').matches
  if (!sectionRef.value) return
  gsap.from('.intern-card', {
    scrollTrigger: { trigger: sectionRef.value, start: 'top 85%' },
    y: 30,
    opacity: 0,
    stagger: 0.12,
    duration: 0.6,
  })
})
</script>

<template>
  <section ref="sectionRef" id="internship" class="section">
    <div class="container">
      <span class="section-label">实习经历</span>
      <h2 class="section-title">Internship</h2>

      <article
        v-for="intern in internships"
        :key="cardKey(intern.company, intern.role)"
        class="intern-card"
        :class="{ 'is-flipped': flippedKey === cardKey(intern.company, intern.role) }"
        tabindex="0"
        role="group"
        :aria-label="`${intern.company}，实习经历`"
        :aria-expanded="
          useTapFlip ? flippedKey === cardKey(intern.company, intern.role) : undefined
        "
        @click="onInternCardClick(intern.company, intern.role)"
        @blur="onInternFlipBlur(intern.company, intern.role, $event)"
        @keydown.enter.prevent="onInternCardClick(intern.company, intern.role)"
        @keydown.space.prevent="onInternCardClick(intern.company, intern.role)"
        @keydown.escape.stop.prevent="onInternFlipEscape(intern.company, intern.role)"
      >
        <div class="intern-card-inner">
          <div class="intern-card-face intern-card-face--front">
            <div class="intern-header">
              <div>
                <h3 class="intern-company">{{ intern.company }}</h3>
                <p class="intern-role">{{ intern.role }}</p>
              </div>
              <span class="intern-period">{{ intern.period }}</span>
            </div>
            <p class="intern-hint intern-hint--hover">悬停查看工作描述</p>
            <p class="intern-hint intern-hint--tap">点按查看工作描述</p>
          </div>
          <div class="intern-card-face intern-card-face--back">
            <p class="intern-desc">{{ intern.desc }}</p>
          </div>
        </div>
      </article>
    </div>
  </section>
</template>

<style scoped>
.section {
  padding: clamp(2rem, 5vh, 3.25rem) 0;
  background: var(--bg-secondary);
  background-image: v-bind(sectionBg);
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
  position: relative;
}

.section::before {
  content: '';
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  z-index: 0;
}

.container {
  max-width: var(--container-max);
  margin: 0 auto;
  padding: 0 var(--container-padding);
  position: relative;
  z-index: 1;
}

.section-label {
  display: inline-block;
  font-size: 12px;
  font-weight: var(--fw-semibold);
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #fff;
  margin-bottom: 8px;
}

.section-title {
  font-size: 28px;
  font-weight: var(--fw-bold);
  color: #fff;
  margin-bottom: 40px;
}

.intern-card {
  position: relative;
  margin: 0 0 20px;
  padding: 0;
  border: none;
  background: transparent;
  perspective: 1200px;
  min-height: 220px;
  outline: none;
  -webkit-tap-highlight-color: transparent;
}

.intern-card:last-child {
  margin-bottom: 0;
}

@media (hover: none) {
  .intern-card {
    cursor: pointer;
  }
}

.intern-card:focus-visible {
  outline: 2px solid rgba(147, 197, 253, 0.65);
  outline-offset: 4px;
  border-radius: var(--radius-md);
}

.intern-card-inner {
  position: relative;
  width: 100%;
  min-height: 220px;
  transform-style: preserve-3d;
  transition: transform 0.65s var(--ease-smooth);
  border-radius: var(--radius-md);
}

.intern-card-face {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 28px 32px;
  border-radius: var(--radius-md);
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  background: rgba(255, 255, 255, 0.06);
  -webkit-backdrop-filter: blur(10px);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.08);
  box-sizing: border-box;
  transition:
    border-color 0.35s var(--ease-smooth),
    box-shadow 0.35s var(--ease-smooth);
}

.intern-card-face--front {
  justify-content: flex-start;
}

.intern-card-face--back {
  transform: rotateY(180deg);
  justify-content: flex-start;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}

.intern-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 0;
  flex-wrap: wrap;
  gap: 8px;
}

.intern-company {
  font-size: 18px;
  font-weight: var(--fw-semibold);
  color: #fff;
}

.intern-role {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.7);
  margin-top: 4px;
}

.intern-period {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.6);
  font-weight: var(--fw-medium);
  white-space: nowrap;
}

.intern-hint {
  margin: auto 0 0;
  padding-top: 12px;
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.03em;
  color: rgba(147, 197, 253, 0.78);
}

.intern-hint--tap {
  display: none;
}

@media (hover: none) {
  .intern-hint--hover {
    display: none;
  }

  .intern-hint--tap {
    display: block;
  }
}

.intern-desc {
  margin: 0;
  font-size: 14px;
  color: rgba(255, 255, 255, 0.78);
  line-height: var(--lh-relaxed);
}

@media (hover: hover) and (pointer: fine) {
  .intern-card:hover .intern-card-inner {
    transform: rotateY(180deg);
  }

  .intern-card:hover .intern-card-face--front {
    border-color: rgba(255, 255, 255, 0.14);
    box-shadow: 0 16px 40px rgba(0, 0, 0, 0.25);
  }
}

.intern-card.is-flipped .intern-card-inner {
  transform: rotateY(180deg);
}

.intern-card.is-flipped .intern-card-face--front {
  border-color: rgba(255, 255, 255, 0.14);
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.25);
}

@media (prefers-reduced-motion: reduce) {
  .intern-card-inner {
    transition-duration: 0.01ms;
  }
}

@media (max-width: 768px) {
  .intern-header {
    flex-direction: column;
  }

  .intern-card-face {
    padding: 22px 20px;
  }
}
</style>
