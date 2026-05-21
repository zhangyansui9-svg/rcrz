<script setup lang="ts">
import { computed, defineAsyncComponent, inject, onMounted, ref } from 'vue'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { PHOTORR_GALLERY, photorrUrl } from '../data/photorrGallery'
import { publicUrl } from '@/utils/publicAsset'

const sectionBg = `url("${publicUrl('sishifour.png')}")`

/** HR 不展示照片树时无需加载 Three，按需拆分 chunk */
const PhotoTree = defineAsyncComponent(() => import('./PhotoTree.vue'))
import { visitorContextKey } from '../injectionKeys'
import { SS_SHOW_HR_TO_FRIEND_WELCOME } from '../visitorStorage'

const sectionRef = ref<HTMLDivElement | null>(null)
const visitor = inject(visitorContextKey)!

/** 招聘/HDR 长页不展示生活照片树；朋友专属页另有完整侧面介绍 */
const isHrViewer = computed(() => visitor.session.value?.role === 'hr')

const photoTreeUrls = computed(() =>
  PHOTORR_GALLERY.map((e) => photorrUrl(e.file)).slice(0, 30),
)

/** 从 HR 长页跳转朋友专区时，称呼固定为来访 gate 与 HR 默认一致的「面试官」 */
function switchToFriendIntro() {
  if (!visitor.session.value) return
  try {
    sessionStorage.setItem(SS_SHOW_HR_TO_FRIEND_WELCOME, '1')
  } catch {
    /* */
  }
  visitor.completeVisitor({
    role: 'friend',
    name: '面试官',
    enteredAt: Date.now(),
  })
}

/** 触控 / 无悬停设备：点击卡片切换翻转（桌面仍用 CSS :hover） */
const flippedKey = ref<string | null>(null)
/** 挂载时检测一次，用于 aria-expanded 与点按逻辑 */
const useTapFlip = ref(false)

function prefersClickFlip(): boolean {
  return useTapFlip.value
}

function onPortfolioCardClick(title: string) {
  if (!prefersClickFlip()) return
  flippedKey.value = flippedKey.value === title ? null : title
}

function onPortfolioFlipBlur(title: string, e: FocusEvent) {
  const root = e.currentTarget as HTMLElement
  const next = e.relatedTarget as Node | null
  if (next && root.contains(next)) return
  if (flippedKey.value === title) flippedKey.value = null
}

function onPortfolioFlipEscape(title: string) {
  if (flippedKey.value === title) flippedKey.value = null
}

const pillars = [
  {
    title: '测试思维与用例',
    text:
      '重视需求可测性与验收口径，习惯从等价类、边界与异常路径设想场景，推动缺陷描述清晰、便于回归。',
  },
  {
    title: '版本节奏与执行',
    text:
      '能在迭代或上线窗口内拆分任务、对齐优先级，兼顾联调、自测与节点交付，减少临近合并的被动救火。',
  },
  {
    title: '跨角色对齐',
    text:
      '与研发、产品对齐复现步骤与期望结果；涉及环境与发布时主动同步依赖与风险，方便测试与运维接手。',
  },
  {
    title: '工具与自动化意识',
    text:
      '善用 Git、脚本与检查清单减轻重复劳动；关注可用 CI / 规范门禁拦截低级错误、缩短反馈周期。',
  },
  {
    title: '运维与发布视角',
    text:
      '理解配置、环境与变更的影响面；关注发布顺序、回滚思路及日志、报错在排障中的路径，配合监控意识。',
  },
  {
    title: '持续学习与复盘',
    text:
      '跟进接口约定、上线 checklist 与质量相关实践；善用 AI 辅助文档与排障，线上问题愿意复盘沉淀。',
  },
]

onMounted(() => {
  useTapFlip.value =
    typeof window !== 'undefined' && window.matchMedia('(hover: none)').matches
  if (!sectionRef.value) return
  gsap.from('.portfolio-card', {
    scrollTrigger: { trigger: sectionRef.value, start: 'top 85%' },
    y: 26,
    opacity: 0,
    stagger: 0.08,
    duration: 0.55,
  })
})
</script>

<template>
  <section ref="sectionRef" id="portfolio" class="section">
    <div class="container">
      <span class="section-label">关于我</span>
      <h2 class="section-title">Portfolio</h2>
      <p class="section-lead">
        意向岗位：<strong>前端开发</strong>、<strong>测试</strong>、<strong>运维</strong>
        —— 以下侧重<strong>测试协作</strong>与<strong>运维发布</strong>侧的习惯与取向，便于快速对齐合作方式。
      </p>

      <div v-if="isHrViewer" class="portfolio-friend-jump-wrap">
        <button type="button" class="portfolio-friend-jump-btn" @click="switchToFriendIntro">
          点击这里跳转个人详情介绍（即朋友身份来访）
        </button>
      </div>

      <div v-else class="portfolio-tree-block">
        <h3 class="portfolio-tree-title">3D 照片树</h3>
        <p class="portfolio-tree-lead">
          拖拽旋转场景，点击照片放大预览；素材与站点图库同源（至多 30 张）。
        </p>
        <p class="portfolio-tree-touch-hint">
          手机 / 平板：单指上下滑动为翻页；双指捏合可缩放 3D 视角。
        </p>
        <PhotoTree :photos="photoTreeUrls" />
      </div>

      <div class="portfolio-grid">
        <article
          v-for="p in pillars"
          :key="p.title"
          class="portfolio-card"
          :class="{ 'is-flipped': flippedKey === p.title }"
          tabindex="0"
          role="group"
          :aria-label="`${p.title}，能力说明`"
          :aria-expanded="useTapFlip ? flippedKey === p.title : undefined"
          @click="onPortfolioCardClick(p.title)"
          @blur="onPortfolioFlipBlur(p.title, $event)"
          @keydown.enter.prevent="onPortfolioCardClick(p.title)"
          @keydown.space.prevent="onPortfolioCardClick(p.title)"
          @keydown.escape.stop.prevent="onPortfolioFlipEscape(p.title)"
        >
          <div class="portfolio-card-inner">
            <div class="portfolio-card-face portfolio-card-face--front">
              <h3 class="portfolio-card-title">{{ p.title }}</h3>
              <p class="portfolio-card-hint portfolio-card-hint--hover">悬停查看详情</p>
              <p class="portfolio-card-hint portfolio-card-hint--tap">点按查看详情</p>
            </div>
            <div class="portfolio-card-face portfolio-card-face--back">
              <p class="portfolio-card-text">{{ p.text }}</p>
            </div>
          </div>
        </article>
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
  margin-bottom: 16px;
}

.section-lead {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.72);
  line-height: var(--lh-relaxed);
  margin-bottom: 32px;
  max-width: 52rem;
}

.section-lead strong {
  color: rgba(147, 197, 253, 0.95);
  font-weight: var(--fw-semibold);
}

.portfolio-friend-jump-wrap {
  margin-bottom: clamp(28px, 5vw, 40px);
  padding: 20px 22px;
  max-width: 42rem;
  border-radius: var(--radius-md);
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  -webkit-backdrop-filter: blur(10px);
  backdrop-filter: blur(10px);
}

.portfolio-friend-jump-btn {
  display: inline;
  margin: 0;
  padding: 0;
  font: inherit;
  font-size: 15px;
  line-height: var(--lh-relaxed);
  text-align: left;
  color: rgba(147, 197, 253, 0.98);
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 4px;
  background: none;
  border: none;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.portfolio-friend-jump-btn:hover {
  color: #fff;
}

.portfolio-friend-jump-btn:focus-visible {
  outline: 2px solid rgba(147, 197, 253, 0.65);
  outline-offset: 4px;
  border-radius: 4px;
}

.portfolio-tree-block {
  margin-bottom: clamp(28px, 5vw, 40px);
}

.portfolio-tree-title {
  font-size: 18px;
  font-weight: var(--fw-semibold);
  color: #fff;
  margin: 0 0 10px;
  letter-spacing: 0.02em;
}

.portfolio-tree-lead {
  margin: 0 0 18px;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.68);
  line-height: var(--lh-relaxed);
  max-width: 42rem;
}

.portfolio-tree-touch-hint {
  display: none;
  margin: -10px 0 16px;
  font-size: 12px;
  line-height: 1.5;
  color: rgba(255, 255, 255, 0.55);
  max-width: 42rem;
}

@media (pointer: coarse) {
  .portfolio-tree-touch-hint {
    display: block;
  }
}

@media (max-width: 768px) {
  .section-title {
    font-size: clamp(22px, 6vw, 28px);
  }

  .section-lead {
    margin-bottom: 24px;
    font-size: 13px;
  }

  .portfolio-tree-title {
    font-size: 16px;
  }

  .portfolio-tree-block :deep(.photo-tree-wrap) {
    min-height: min(44vh, 420px);
    border-radius: 14px;
  }

  .portfolio-tree-block :deep(.photo-tree-canvas-host) {
    height: min(44vh, 420px);
    min-height: 240px;
  }

  .portfolio-card-face {
    padding: 16px 14px;
  }
}

.portfolio-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 14px;
  width: 100%;
  min-width: 0;
}

@media (min-width: 560px) {
  .portfolio-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

/** 宽屏固定一排三列，六张卡 2 行排满 */
@media (min-width: 900px) {
  .portfolio-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 16px;
  }
}

.portfolio-card {
  position: relative;
  margin: 0;
  padding: 0;
  border: none;
  background: transparent;
  perspective: 1100px;
  min-height: 188px;
  outline: none;
  cursor: default;
  -webkit-tap-highlight-color: transparent;
}

@media (hover: none) {
  .portfolio-card {
    cursor: pointer;
  }
}

.portfolio-card:focus-visible {
  outline: 2px solid rgba(147, 197, 253, 0.65);
  outline-offset: 4px;
  border-radius: var(--radius-md);
}

.portfolio-card-inner {
  position: relative;
  width: 100%;
  min-height: 188px;
  transform-style: preserve-3d;
  transition: transform 0.65s var(--ease-smooth);
  border-radius: var(--radius-md);
}

.portfolio-card-face {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 18px 20px;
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

.portfolio-card-face--back {
  transform: rotateY(180deg);
  justify-content: flex-start;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}

.portfolio-card-title {
  font-size: clamp(15px, 1.05vw, 17px);
  font-weight: var(--fw-semibold);
  color: #fff;
  margin: 0 0 8px;
  letter-spacing: 0.02em;
  line-height: 1.38;
}

.portfolio-card-hint {
  margin: 0;
  font-size: clamp(11px, 0.85vw, 12px);
  font-weight: 500;
  letter-spacing: 0.03em;
  color: rgba(147, 197, 253, 0.8);
}

.portfolio-card-hint--tap {
  display: none;
}

@media (hover: none) {
  .portfolio-card-hint--hover {
    display: none;
  }

  .portfolio-card-hint--tap {
    display: block;
  }
}

.portfolio-card-text {
  margin: 0;
  font-size: clamp(13px, 0.95vw, 14.5px);
  color: rgba(255, 255, 255, 0.85);
  line-height: 1.62;
}

@media (hover: hover) and (pointer: fine) {
  .portfolio-card:hover .portfolio-card-inner {
    transform: rotateY(180deg);
  }

  .portfolio-card:hover .portfolio-card-face--front {
    border-color: rgba(255, 255, 255, 0.14);
    box-shadow: 0 12px 36px rgba(0, 0, 0, 0.22);
  }
}

.portfolio-card.is-flipped .portfolio-card-inner {
  transform: rotateY(180deg);
}

.portfolio-card.is-flipped .portfolio-card-face--front {
  border-color: rgba(255, 255, 255, 0.14);
  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.22);
}

@media (prefers-reduced-motion: reduce) {
  .portfolio-card-inner {
    transition-duration: 0.01ms;
  }
}
</style>
