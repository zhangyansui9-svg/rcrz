<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { publicUrl } from '@/utils/publicAsset'

const sectionBg = `url("${publicUrl('sishitwo.png')}")`
const sectionRef = ref<HTMLDivElement | null>(null)
const reduceMotion = ref(false)

const projects = [
  {
    name: '校园小窝',
    tag: '全栈搭建 · uni-app',
    period: '2025.10 - 2026.01',
    desc: '从零搭建的校园社交平台，基于 uni-app，覆盖 H5、APP 与小程序多端。',
    highlights: [
      '主导前端架构设计与核心页面落地',
      '完成发帖、分区展示、站内信、用户中心等核心模块',
      '图片懒加载、路由分包与分页预加载等优化，将首屏由约 2.8s 降至约 1.2s',
      '响应式布局，兼顾手机与平板体验',
    ],
    tech: ['uni-app', 'Vue', '多端', '性能优化'],
  },
  {
    name: '回声英语后台管理系统',
    tag: '前端开发',
    company: '互联网实战有限公司',
    period: '2026.03 - 2026.04',
    desc: '企业级后台：用户与课程配置、数据看板、学分体系等模块。',
    highlights: [
      'Vue 3 + TypeScript + Element Plus，类型安全与组件化开发',
      '搭建统一 API 层，用户管理效率提升约 60%',
      '规范请求/响应与错误处理，联调效率提升约 40%，线上错误率显著下降',
      '学分体系与遗忘曲线相关能力落地，支撑学习效果统计',
    ],
    tech: ['Vue 3', 'TypeScript', 'Element Plus'],
  },
]

onMounted(() => {
  reduceMotion.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!sectionRef.value) return
  gsap.from('.project-card', {
    scrollTrigger: { trigger: sectionRef.value, start: 'top 85%' },
    y: 30,
    opacity: 0,
    stagger: 0.12,
    duration: 0.6,
  })
})

function onCardMove(e: MouseEvent) {
  if (reduceMotion.value) return
  const el = e.currentTarget as HTMLElement
  const r = el.getBoundingClientRect()
  const x = (e.clientX - r.left) / r.width - 0.5
  const y = (e.clientY - r.top) / r.height - 0.5
  el.style.setProperty('--tilt-y', `${(-x * 11).toFixed(2)}deg`)
  el.style.setProperty('--tilt-x', `${(y * 9).toFixed(2)}deg`)
  const px = ((e.clientX - r.left) / r.width) * 100
  const py = ((e.clientY - r.top) / r.height) * 100
  el.style.setProperty('--spot-x', `${px.toFixed(1)}%`)
  el.style.setProperty('--spot-y', `${py.toFixed(1)}%`)
}

function onCardLeave(e: MouseEvent) {
  const el = e.currentTarget as HTMLElement
  el.style.setProperty('--tilt-x', '0deg')
  el.style.setProperty('--tilt-y', '0deg')
  el.style.setProperty('--spot-x', '50%')
  el.style.setProperty('--spot-y', '50%')
}
</script>

<template>
  <section ref="sectionRef" id="projects" class="section">
    <div class="container">
      <span class="section-label">项目经历</span>
      <h2 class="section-title">Projects</h2>

      <div class="projects-grid">
        <div
          class="project-card"
          v-for="project in projects"
          :key="project.name"
          @mousemove="onCardMove"
          @mouseleave="onCardLeave"
        >
          <div class="project-card-head">
            <div>
              <h3 class="project-name">{{ project.name }}</h3>
              <p class="project-tag">{{ project.tag }}</p>
              <p v-if="project.company" class="project-company">{{ project.company }}</p>
            </div>
            <span class="project-period">{{ project.period }}</span>
          </div>
          <p class="project-desc">{{ project.desc }}</p>
          <ul class="project-highlights">
            <li v-for="(h, i) in project.highlights" :key="i">{{ h }}</li>
          </ul>
          <div class="project-tech">
            <span v-for="t in project.tech" :key="t" class="tech-tag">{{ t }}</span>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.section {
  padding: clamp(2rem, 5vh, 3.25rem) 0;
  background: var(--bg-primary);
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

.projects-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr));
  gap: 24px;
  perspective: 1100px;
  width: 100%;
  min-width: 0;
}

.project-card {
  --tilt-x: 0deg;
  --tilt-y: 0deg;
  --lift: 0px;
  --spot-x: 50%;
  --spot-y: 50%;
  position: relative;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.06);
  -webkit-backdrop-filter: blur(10px);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: var(--radius-md);
  padding: 28px;
  transform: perspective(900px) rotateX(var(--tilt-x)) rotateY(var(--tilt-y)) translateY(var(--lift));
  transition:
    transform 0.18s ease-out,
    box-shadow 0.35s var(--ease-smooth),
    border-color 0.35s var(--ease-smooth),
    background 0.35s var(--ease-smooth);
}

.project-card::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: radial-gradient(
    520px circle at var(--spot-x) var(--spot-y),
    rgba(147, 197, 253, 0.16),
    transparent 58%
  );
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.35s ease;
  z-index: 0;
}

.project-card:hover::after {
  opacity: 1;
}

.project-card > * {
  position: relative;
  z-index: 1;
}

.project-card:hover {
  --lift: -6px;
  box-shadow:
    0 20px 50px rgba(0, 0, 0, 0.35),
    0 0 0 1px rgba(255, 255, 255, 0.1);
  border-color: rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.09);
}

.project-card-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 12px;
  flex-wrap: wrap;
}

.project-name {
  font-size: 17px;
  font-weight: var(--fw-semibold);
  color: #fff;
  margin-bottom: 4px;
}

.project-tag {
  font-size: 13px;
  color: rgba(147, 197, 253, 0.85);
  font-weight: var(--fw-medium);
}

.project-company {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.55);
  margin-top: 6px;
}

.project-period {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.55);
  font-weight: var(--fw-medium);
  white-space: nowrap;
}

.project-desc {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.75);
  line-height: var(--lh-relaxed);
  margin-bottom: 16px;
}

.project-highlights {
  margin: 0 0 20px;
  padding-left: 1.1rem;
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.68);
  line-height: var(--lh-relaxed);
}

.project-highlights li::marker {
  color: rgba(147, 197, 253, 0.55);
}

.project-tech {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tech-tag {
  font-size: 12px;
  padding: 4px 12px;
  background: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.9);
  border-radius: var(--radius-full);
  font-weight: var(--fw-medium);
  transition:
    transform 0.25s var(--ease-smooth),
    background 0.25s ease,
    box-shadow 0.25s ease;
}

.project-card:hover .tech-tag {
  background: rgba(255, 255, 255, 0.14);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
}

.project-card:hover .tech-tag:nth-child(1) {
  transition-delay: 0ms;
}
.project-card:hover .tech-tag:nth-child(2) {
  transition-delay: 35ms;
}
.project-card:hover .tech-tag:nth-child(3) {
  transition-delay: 70ms;
}
.project-card:hover .tech-tag:nth-child(4) {
  transition-delay: 105ms;
}
.project-card:hover .tech-tag:nth-child(5) {
  transition-delay: 140ms;
}

@media (prefers-reduced-motion: reduce) {
  .project-card::after {
    display: none;
  }
}
</style>
