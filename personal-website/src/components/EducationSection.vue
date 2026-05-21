<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { publicUrl } from '@/utils/publicAsset'

const sectionBg = `url("${publicUrl('sishione.png')}")`

const sectionRef = ref<HTMLDivElement | null>(null)
const flippedKey = ref<string | null>(null)
const useTapFlip = ref(false)

function prefersClickFlip(): boolean {
  return useTapFlip.value
}

function onEduCardClick(school: string) {
  if (!prefersClickFlip()) return
  flippedKey.value = flippedKey.value === school ? null : school
}

function onEduFlipBlur(school: string, e: FocusEvent) {
  const root = e.currentTarget as HTMLElement
  const next = e.relatedTarget as Node | null
  if (next && root.contains(next)) return
  if (flippedKey.value === school) flippedKey.value = null
}

function onEduFlipEscape(school: string) {
  if (flippedKey.value === school) flippedKey.value = null
}

const education = [
  {
    school: '河北工业职业技术大学',
    degree: '专科 · 计算机类',
    period: '2024.09 - 2027.06',
    intro:
      '系统掌握前端基础与工程化实践，熟悉 Vue / uni-app 多端开发与后台管理系统建设。',
    bullets: [
      '语言基础：熟练掌握 HTML5/CSS3、JavaScript（ES6+）、TypeScript；理解盒模型与 Flex/Grid 布局',
      '框架生态：熟练掌握 Vue2/Vue3（Vue Router、Pinia）、uni-app 跨端、Composition API 与自定义 hooks',
      '工程化：熟练使用 Vite、Git、ESLint/Prettier，具备基础 Webpack 配置能力',
      '业务与多端：熟悉 Element Plus、uView UI；理解 HTTP 与 RESTful 接口规范；具备小程序 / H5 / APP 多端开发经验',
    ],
    honor:
      '「AtomGit × 河北工业职业技术大学」校园 AI 应用开发大赛 三等奖',
  },
]

onMounted(() => {
  useTapFlip.value =
    typeof window !== 'undefined' && window.matchMedia('(hover: none)').matches
  if (!sectionRef.value) return
  gsap.from('.edu-card', {
    scrollTrigger: { trigger: sectionRef.value, start: 'top 85%' },
    y: 30,
    opacity: 0,
    duration: 0.6,
  })
})
</script>

<template>
  <section ref="sectionRef" id="education" class="section">
    <div class="container">
      <span class="section-label">教育经历</span>
      <h2 class="section-title">Education</h2>

      <article
        v-for="edu in education"
        :key="edu.school"
        class="edu-card"
        :class="{ 'is-flipped': flippedKey === edu.school }"
        tabindex="0"
        role="group"
        :aria-label="`${edu.school}，教育经历`"
        :aria-expanded="useTapFlip ? flippedKey === edu.school : undefined"
        @click="onEduCardClick(edu.school)"
        @blur="onEduFlipBlur(edu.school, $event)"
        @keydown.enter.prevent="onEduCardClick(edu.school)"
        @keydown.space.prevent="onEduCardClick(edu.school)"
        @keydown.escape.stop.prevent="onEduFlipEscape(edu.school)"
      >
        <div class="edu-card-inner">
          <div class="edu-card-face edu-card-face--front">
            <div class="edu-header">
              <div>
                <h3 class="edu-school">{{ edu.school }}</h3>
                <p class="edu-degree">{{ edu.degree }}</p>
              </div>
              <span class="edu-period">{{ edu.period }}</span>
            </div>
            <p class="edu-desc">{{ edu.intro }}</p>
            <p class="edu-hint edu-hint--hover">悬停查看要点与荣誉</p>
            <p class="edu-hint edu-hint--tap">点按查看要点与荣誉</p>
          </div>
          <div class="edu-card-face edu-card-face--back">
            <ul v-if="edu.bullets?.length" class="edu-bullets">
              <li v-for="(line, i) in edu.bullets" :key="i">{{ line }}</li>
            </ul>
            <p v-if="edu.honor" class="edu-honor">{{ edu.honor }}</p>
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

.edu-card {
  position: relative;
  margin: 0;
  padding: 0;
  border: none;
  background: transparent;
  perspective: 1200px;
  min-height: 280px;
  outline: none;
  -webkit-tap-highlight-color: transparent;
}

@media (hover: none) {
  .edu-card {
    cursor: pointer;
  }
}

.edu-card:focus-visible {
  outline: 2px solid rgba(147, 197, 253, 0.65);
  outline-offset: 4px;
  border-radius: var(--radius-md);
}

.edu-card-inner {
  position: relative;
  width: 100%;
  min-height: 280px;
  transform-style: preserve-3d;
  transition: transform 0.65s var(--ease-smooth);
  border-radius: var(--radius-md);
}

.edu-card-face {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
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

.edu-card-face--back {
  transform: rotateY(180deg);
  justify-content: flex-start;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}

.edu-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 16px;
  flex-wrap: wrap;
  gap: 8px;
}

.edu-school {
  font-size: 18px;
  font-weight: var(--fw-semibold);
  color: #fff;
}

.edu-degree {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.8);
  margin-top: 4px;
}

.edu-period {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.6);
  font-weight: var(--fw-medium);
  white-space: nowrap;
}

.edu-desc {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.78);
  line-height: var(--lh-relaxed);
  margin: 0 0 auto;
}

.edu-hint {
  margin: 14px 0 0;
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.03em;
  color: rgba(147, 197, 253, 0.78);
}

.edu-hint--tap {
  display: none;
}

@media (hover: none) {
  .edu-hint--hover {
    display: none;
  }

  .edu-hint--tap {
    display: block;
  }
}

.edu-bullets {
  margin: 0;
  padding-left: 1.15rem;
  display: flex;
  flex-direction: column;
  gap: 10px;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.72);
  line-height: var(--lh-relaxed);
}

.edu-bullets li {
  padding-left: 0.15rem;
}

.edu-bullets li::marker {
  color: rgba(147, 197, 253, 0.65);
}

.edu-honor {
  margin-top: 18px;
  padding-top: 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  font-size: 13px;
  color: rgba(167, 243, 208, 0.85);
  line-height: var(--lh-relaxed);
}

@media (hover: hover) and (pointer: fine) {
  .edu-card:hover .edu-card-inner {
    transform: rotateY(180deg);
  }

  .edu-card:hover .edu-card-face--front {
    border-color: rgba(255, 255, 255, 0.14);
    box-shadow: 0 16px 40px rgba(0, 0, 0, 0.25);
  }
}

.edu-card.is-flipped .edu-card-inner {
  transform: rotateY(180deg);
}

.edu-card.is-flipped .edu-card-face--front {
  border-color: rgba(255, 255, 255, 0.14);
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.25);
}

@media (prefers-reduced-motion: reduce) {
  .edu-card-inner {
    transition-duration: 0.01ms;
  }
}

@media (max-width: 768px) {
  .edu-header {
    flex-direction: column;
  }

  .edu-card-face {
    padding: 22px 20px;
  }
}
</style>
