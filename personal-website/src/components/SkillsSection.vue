<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { publicUrl } from '@/utils/publicAsset'

const sectionBg = `url("${publicUrl('sishifive.png')}")`
const sectionRef = ref<HTMLDivElement | null>(null)
const reduceMotion = ref(false)
const coarsePointer = ref(false)

function onGroupMove(e: MouseEvent) {
  if (reduceMotion.value) return
  const el = e.currentTarget as HTMLElement
  const r = el.getBoundingClientRect()
  const x = (e.clientX - r.left) / r.width - 0.5
  const y = (e.clientY - r.top) / r.height - 0.5
  const m = coarsePointer.value ? 0.42 : 1
  el.style.setProperty('--g-tilt-y', `${(-x * 8 * m).toFixed(2)}deg`)
  el.style.setProperty('--g-tilt-x', `${(y * 6 * m).toFixed(2)}deg`)
}

function onGroupLeave(e: MouseEvent) {
  const el = e.currentTarget as HTMLElement
  el.style.setProperty('--g-tilt-x', '0deg')
  el.style.setProperty('--g-tilt-y', '0deg')
}

const skillGroups = [
  {
    category: '语言与基础',
    skills: ['HTML5 / CSS3', 'JavaScript ES6+', 'TypeScript', 'Flex / Grid', '盒模型'],
  },
  {
    category: '框架与生态',
    skills: ['Vue2 / Vue3', 'Vue Router', 'Pinia', 'uni-app', 'Composition API', '自定义 hooks'],
  },
  {
    category: '工程化',
    skills: ['Vite', 'Git', 'ESLint / Prettier', 'Webpack（基础）'],
  },
  {
    category: '业务与多端',
    skills: ['Element Plus', 'uView UI', 'HTTP / RESTful', '小程序', 'H5', 'APP'],
  },
  {
    category: '学习与适应',
    skills: [
      '快速学习与演进',
      '对齐上级 · 听从安排',
      '技能上手 · 即学即用',
      '自我迭代与完善',
    ],
  },
]

onMounted(() => {
  reduceMotion.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  coarsePointer.value = window.matchMedia('(pointer: coarse)').matches
  if (!sectionRef.value) return
  gsap.from('.skill-group', {
    scrollTrigger: { trigger: sectionRef.value, start: 'top 85%' },
    y: 30,
    opacity: 0,
    stagger: 0.1,
    duration: 0.6,
  })
})
</script>

<template>
  <section ref="sectionRef" id="skills" class="section">
    <div class="container">
      <span class="section-label">专业技能</span>
      <h2 class="section-title">Skills</h2>

      <div class="skills-grid">
        <div
          class="skill-group"
          v-for="group in skillGroups"
          :key="group.category"
          tabindex="0"
          :aria-label="`${group.category} 技能标签`"
          @mousemove="onGroupMove"
          @mouseleave="onGroupLeave"
        >
          <h3 class="skill-category">{{ group.category }}</h3>
          <ul class="skill-list">
            <li v-for="skill in group.skills" :key="skill" class="skill-item">{{ skill }}</li>
          </ul>
        </div>
      </div>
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

.skills-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
  gap: 24px;
  width: 100%;
  min-width: 0;
}

@media (min-width: 900px) {
  .skills-grid {
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 14px;
  }

  .skill-group {
    padding: 22px 16px;
  }
}

.skill-group {
  --g-tilt-x: 0deg;
  --g-tilt-y: 0deg;
  --g-lift: 0px;
  min-width: 0;
  outline: none;
  background: rgba(255, 255, 255, 0.06);
  border-radius: var(--radius-md);
  padding: 28px;
  -webkit-backdrop-filter: blur(10px);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.08);
  transform: perspective(880px) rotateX(var(--g-tilt-x)) rotateY(var(--g-tilt-y)) translateY(var(--g-lift));
  transition:
    transform 0.2s ease-out,
    border-color 0.3s var(--ease-smooth),
    box-shadow 0.3s var(--ease-smooth),
    background 0.3s ease;
}

.skill-group:hover {
  --g-lift: -4px;
  border-color: rgba(255, 255, 255, 0.14);
  box-shadow: 0 18px 44px rgba(0, 0, 0, 0.28);
  background: rgba(255, 255, 255, 0.08);
}

.skill-group:focus-visible {
  border-color: rgba(147, 197, 253, 0.28);
  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.22);
  outline: 2px solid rgba(147, 197, 253, 0.45);
  outline-offset: 3px;
}

@media (hover: hover) and (pointer: fine) {
  .skill-group:focus-visible {
    --g-lift: -3px;
  }
}

@media (pointer: coarse) {
  .skill-group:hover {
    --g-lift: -2px;
  }
}

@media (max-width: 899px) {
  .skill-group {
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
  }
}

.skill-category {
  font-size: 15px;
  font-weight: var(--fw-semibold);
  color: #fff;
  margin-bottom: 20px;
}

.skill-list {
  list-style: none;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.skill-item {
  flex-shrink: 0;
  font-size: 12.5px;
  padding: 6px 12px;
  background: rgba(255, 255, 255, 0.08);
  color: rgba(255, 255, 255, 0.85);
  border-radius: var(--radius-full);
  font-weight: var(--fw-medium);
  cursor: default;
  white-space: nowrap;
  transition:
    transform 0.28s var(--ease-smooth),
    background 0.28s var(--ease-smooth),
    box-shadow 0.28s var(--ease-smooth);
}

.skill-item:hover {
  transform: translateY(-3px) scale(1.04);
  background: rgba(96, 165, 250, 0.22);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
}

@media (prefers-reduced-motion: reduce) {
  .skill-group {
    transform: none;
  }

  .skill-group:hover {
    --g-lift: 0px;
  }
}
</style>
