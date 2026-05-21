<script setup lang="ts">
import { computed, inject, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { footprintsModalOpenKey, visitorContextKey } from '../injectionKeys'
import { PHOTORR_GALLERY, photorrUrl } from '../data/photorrGallery'
import { SS_SHOW_HR_TO_FRIEND_WELCOME } from '../visitorStorage'
import ParticleChristmasPhotoWall from './ParticleChristmasPhotoWall.vue'
import ContactMeModal from './ContactMeModal.vue'
import { publicUrl } from '@/utils/publicAsset'

const friendPageBgLayer = `url("${publicUrl('sishitwo.png')}")`
const friendAvatarBg = `linear-gradient(145deg, rgba(99, 102, 241, 0.3), rgba(14, 165, 233, 0.15)), url("${publicUrl('sishifour.png')}") center / cover no-repeat`
const passionCardBg = `linear-gradient(180deg, rgba(15, 23, 42, 0.2) 0%, rgba(15, 23, 42, 0.75) 100%), url("${publicUrl('sishisix.png')}") center / cover no-repeat`

const ctx = inject(visitorContextKey)!
const footprintsModalOpen = inject(footprintsModalOpenKey)!

const visitorName = computed(() => ctx.session.value?.name?.trim() || '朋友')

/** 图库：public/photorr 下的照片（仅收录 JPG/JPEG，浏览器对 HEIC 支持不一致） */
interface GalleryPhoto {
  src: string
  title: string
  caption: string
}

const galleryPhotos: GalleryPhoto[] = PHOTORR_GALLERY.map((entry, i) => {
  const short = entry.file.replace(/\.(jpe?g)$/i, '')
  const title = entry.title?.trim()
  const caption = entry.caption?.trim()
  return {
    src: photorrUrl(entry.file),
    title: title || `相册 · ${i + 1}`,
    caption: caption || `photorr / ${short}`,
  }
})

/** Canvas 粒子圣诞树照片墙使用的 URL（与图库同源） */
const galleryPhotoUrls = computed(() => galleryPhotos.map((p) => p.src))

const galleryCardCoverStyle = computed(() => ({
  '--gal-cover': galleryPhotos[0] ? `url("${galleryPhotos[0].src}")` : 'none',
}))

const galleryOpen = ref(false)
const contactMeOpen = ref(false)
/** HR 从简历页「关于我」跳转过来时欢迎一次 */
const hrWelcomeOpen = ref(false)

function closeHrWelcome() {
  hrWelcomeOpen.value = false
}

function openGallery() {
  galleryOpen.value = true
}

function closeGallery() {
  galleryOpen.value = false
}

function openFootprintsModal() {
  footprintsModalOpen.value = true
}

function onGalleryKeydown(e: KeyboardEvent) {
  if (e.key !== 'Escape') return
  if (hrWelcomeOpen.value) {
    e.preventDefault()
    closeHrWelcome()
    return
  }
  if (!galleryOpen.value) return
  if (e.defaultPrevented) return
  e.preventDefault()
  closeGallery()
}

watch([galleryOpen, footprintsModalOpen, contactMeOpen, hrWelcomeOpen], ([gal, foot, contact, hrWel]) => {
  if (typeof document === 'undefined') return
  document.body.style.overflow = gal || foot || contact || hrWel ? 'hidden' : ''
})

onMounted(() => {
  window.addEventListener('keydown', onGalleryKeydown)
  try {
    if (sessionStorage.getItem(SS_SHOW_HR_TO_FRIEND_WELCOME) === '1') {
      sessionStorage.removeItem(SS_SHOW_HR_TO_FRIEND_WELCOME)
      nextTick(() => {
        hrWelcomeOpen.value = true
      })
    }
  } catch {
    /* */
  }
})

onUnmounted(() => {
  window.removeEventListener('keydown', onGalleryKeydown)
  if (typeof document !== 'undefined') document.body.style.overflow = ''
})

/** 本站主人展示信息（朋友入口独立文案，可与 HR 长页不完全相同） */
const HOST_NAME = 'Hm'
const HOST_ROLE = '河北工职大 · 计算机类 | 前端 · 拼装 · Demo'
const HOST_MOTTO = '不忘初心，追求卓越'
const HOST_STATUS = '朋友专属入口 · 与招聘浏览模式独立'

/** 自我介绍：分段展示，便于排版 */
const INTRO_PARAS = [
  '我是火象星座，性格直率真诚，待人温和，习惯好好沟通、稳步把事做好。',
  '业余时间喜欢拼装手作，也爱捣鼓一些小 Demo，享受动手创作带来的满足感。',
  '我很热爱生活，对自己的优势与不足有清晰认知，很少陷入无意义的内耗。喜欢探索世界，乐于尝试新鲜事物，对认准的事会全力以赴，为自己的选择负责。',
  '技术上主要使用 Vue /uni-app 开发，欢迎添加微信或发送邮件交流，想聊天、合作，点击下方「联系我」即可。',
]

const geekTags = ['火象体质', '性格温和', '拼装控', '小 Demo 玩家', '说走就走', '敢梭哈也敢扛']

const stats = [
  { value: '多项', label: '项目与实践经验' },
  { value: '持续', label: '更新博客与学习笔记' },
]

const techStack = [
  'Vue 3 / TypeScript / Vite',
  'uni-app 多端（H5 · 小程序 · APP）',
  'Element Plus / 业务组件库',
  'Git / ESLint / Prettier',
  'HTTP / RESTful 接口',
]

</script>

<template>
  <!-- Lenis 在朋友页 stop() 后仍会拦截 wheel：标记后使用原生滚动 -->
  <div class="friend-root" data-lenis-prevent>
    <div class="friend-bg" aria-hidden="true" />
    <div class="friend-bg-dim" aria-hidden="true" />

    <header class="friend-top">
      <p class="friend-badge">
        <span class="friend-badge-dot" aria-hidden="true" />
        欢迎来访，{{ visitorName }}
      </p>
      <button type="button" class="friend-switch" @click="ctx.reopenVisitorGate">
        切换身份（HR / 朋友）
      </button>
    </header>

    <div class="friend-grid">
      <!-- 左栏：主人名片 -->
      <aside class="friend-col glass-card friend-profile">
        <div class="friend-avatar" role="img" aria-label="站点背景预览" />
        <h1 class="friend-name">{{ HOST_NAME }}</h1>
        <p class="friend-role-pill">{{ HOST_ROLE }}</p>
        <p class="friend-motto">{{ HOST_MOTTO }}</p>
        <p class="friend-ver">{{ HOST_STATUS }}</p>
        <button type="button" class="friend-cta" @click="contactMeOpen = true">
          <span>点击联系我</span>
          <span aria-hidden="true">→</span>
        </button>
        <div class="friend-geek">
          <h2 class="friend-geek-title">极客档案 // GEEK PROFILE</h2>
          <ul class="friend-tags">
            <li v-for="t in geekTags" :key="t" class="friend-tag">{{ t }}</li>
          </ul>
        </div>
      </aside>

      <!-- 中栏：介绍 + 两卡片 -->
      <div class="friend-col friend-middle">
        <section class="glass-card friend-intro">
          <p class="friend-intro-badge">关于我</p>
          <h2 class="friend-intro-h2">
            Hello, I'm
            <span class="friend-gradient-name">{{ HOST_NAME }}</span>
          </h2>
          <div class="friend-intro-body">
            <p v-for="(para, i) in INTRO_PARAS" :key="i" class="friend-intro-p">{{ para }}</p>
          </div>
        </section>
        <div class="friend-subgrid">
          <button
            type="button"
            class="glass-card friend-mini friend-mini--gallery"
            :style="galleryCardCoverStyle"
            aria-label="打开我的图库"
            @click="openGallery()"
          >
            <span class="friend-mini-label">我的图库</span>
            <span class="friend-mini-hint">
              共 {{ galleryPhotos.length }} 张 · 记录生活，记录美好
            </span>
          </button>
          <button
            type="button"
            class="glass-card friend-mini friend-mini--passion"
            aria-label="打开热爱生命"
            @click.stop="openFootprintsModal"
          >
            <span class="friend-mini-label">我的热爱</span>
            <span class="friend-mini-hint">热爱生命</span>
          </button>
        </div>
      </div>

      <!-- 右栏：数据 + 技术栈 -->
      <aside class="friend-col friend-right">
        <section class="glass-card friend-stats">
          <div v-for="s in stats" :key="s.label" class="friend-stat">
            <span class="friend-stat-value">{{ s.value }}</span>
            <span class="friend-stat-label">{{ s.label }}</span>
          </div>
        </section>
        <section class="glass-card friend-stack">
          <h2 class="friend-stack-title">技术栈</h2>
          <ul class="friend-stack-list">
            <li v-for="line in techStack" :key="line" class="friend-stack-item">
              <span class="friend-stack-ic" aria-hidden="true">&lt;/&gt;</span>
              {{ line }}
            </li>
          </ul>
        </section>
      </aside>
    </div>

    <p class="friend-foot">
      这是<strong>朋友访客</strong>专属界面；招聘方请选择 HR 身份进入完整简历长页。
    </p>

    <!-- 我的图库：全屏弹层内 3D 旋转树 + 环绕照片（独立于 HR 长页） -->
    <Teleport to="body">
      <Transition name="gal-scrim">
        <div
          v-if="galleryOpen"
          class="gal-root"
          data-lenis-prevent
          role="dialog"
          aria-modal="true"
          aria-labelledby="gal-title"
        >
          <div class="gal-scrim" aria-hidden="true" @click="closeGallery" />
          <div class="gal-shell">
            <header class="gal-head">
              <div>
                <h2 id="gal-title" class="gal-title">我的图库</h2>
                <p class="gal-sub">
                  共 {{ galleryPhotos.length }} 张 · 粒子圣诞树螺旋环绕 · 点击照片可看大图 · 背景可缓慢漂移
                </p>
              </div>
              <button type="button" class="gal-close" aria-label="关闭图库" @click="closeGallery">
                ✕
              </button>
            </header>

            <div class="gal-stage gal-stage--tree" role="presentation">
              <ParticleChristmasPhotoWall
                variant="immersive"
                class="gal-photo-tree"
                :photos="galleryPhotoUrls"
                :photo-details="galleryPhotos"
              />
            </div>

            <p class="gal-hint">
              Esc 关闭图库 · 点击背景关闭 · 预览大图打开时 Esc 先关闭预览 · HEIC 需导出为 JPG 才能在网页展示
            </p>
          </div>
        </div>
      </Transition>
    </Teleport>

    <Teleport to="body">
      <Transition name="hr-welcome">
        <div
          v-if="hrWelcomeOpen"
          class="hr-welcome-root"
          role="dialog"
          aria-modal="true"
          aria-labelledby="hr-welcome-title"
          @click.self="closeHrWelcome"
        >
          <div class="hr-welcome-card">
            <p id="hr-welcome-title" class="hr-welcome-title">向您问好</p>
            <p class="hr-welcome-body">
              您好呀～感谢您从简历页过来，愿意多看一眼工作之外的侧面。下面的界面会更轻松随意些，您不必拘谨，随意逛逛就好，祝您浏览愉快。
            </p>
            <button type="button" class="hr-welcome-btn" @click="closeHrWelcome">好的</button>
          </div>
        </div>
      </Transition>
    </Teleport>

    <ContactMeModal v-model="contactMeOpen" />
  </div>
</template>

<style scoped>
.friend-root {
  position: relative;
  min-height: 100vh;
  min-height: 100dvh;
  padding: clamp(16px, 3vw, 28px);
  padding-top: max(clamp(16px, 3vw, 28px), env(safe-area-inset-top, 0px));
  padding-bottom: max(24px, env(safe-area-inset-bottom));
  padding-left: max(clamp(16px, 3vw, 28px), env(safe-area-inset-left, 0px));
  padding-right: max(clamp(16px, 3vw, 28px), env(safe-area-inset-right, 0px));
  font-family: var(--font-sans, system-ui, sans-serif);
  color: rgba(248, 250, 255, 0.92);
  overflow-x: hidden;
  overflow-y: auto;
}

.friend-bg {
  position: fixed;
  inset: 0;
  z-index: 0;
  background-color: #0f0a1a;
  background-image:
    radial-gradient(ellipse 80% 60% at 20% 20%, rgba(99, 102, 241, 0.2), transparent 55%),
    radial-gradient(ellipse 70% 50% at 82% 72%, rgba(56, 189, 248, 0.1), transparent 50%),
    linear-gradient(165deg, rgba(15, 10, 26, 0.82) 0%, rgba(18, 12, 32, 0.9) 100%),
    v-bind(friendPageBgLayer);
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
  pointer-events: none;
}

.friend-bg-dim {
  position: fixed;
  inset: 0;
  z-index: 0;
  background: rgba(8, 6, 18, 0.45);
  pointer-events: none;
}

.friend-top {
  position: relative;
  z-index: 1;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: clamp(18px, 3vw, 28px);
}

.friend-badge {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 8px 14px;
  font-size: 13px;
  font-weight: 600;
  color: rgba(226, 232, 255, 0.95);
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 999px;
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

.friend-badge-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: linear-gradient(135deg, #818cf8, #38bdf8);
  box-shadow: 0 0 12px rgba(129, 140, 248, 0.6);
}

.friend-switch {
  padding: 8px 14px;
  font-size: 12px;
  font-weight: 600;
  color: rgba(199, 210, 254, 0.9);
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 10px;
  cursor: pointer;
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  transition:
    background 0.2s ease,
    border-color 0.2s ease;
}

.friend-switch:hover {
  background: rgba(255, 255, 255, 0.1);
  border-color: rgba(255, 255, 255, 0.22);
}

.glass-card {
  position: relative;
  z-index: 1;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: var(--radius-lg, 20px);
  backdrop-filter: blur(18px) saturate(1.2);
  -webkit-backdrop-filter: blur(18px) saturate(1.2);
  box-shadow:
    0 16px 48px rgba(0, 0, 0, 0.35),
    inset 0 1px 0 rgba(255, 255, 255, 0.08);
}

.friend-grid {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: minmax(252px, 1fr) minmax(300px, 1.4fr) minmax(232px, 1fr);
  gap: clamp(16px, 2.2vw, 24px);
  max-width: 1320px;
  margin: 0 auto;
  align-items: stretch;
}

.friend-profile {
  padding: clamp(22px, 2.6vw, 30px);
  display: flex;
  flex-direction: column;
  align-items: stretch;
  align-self: stretch;
  min-height: 0;
}

.friend-avatar {
  width: 100%;
  aspect-ratio: 1;
  max-height: 212px;
  margin: 0 auto 18px;
  border-radius: 50%;
  background: v-bind(friendAvatarBg);
  border: 2px solid rgba(255, 255, 255, 0.15);
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.35);
}

.friend-name {
  font-size: clamp(1.6rem, 3vw, 2rem);
  font-weight: 800;
  letter-spacing: -0.02em;
  text-align: center;
  color: #fff;
}

.friend-role-pill {
  margin-top: 10px;
  padding: 6px 12px;
  font-size: 12px;
  font-weight: 600;
  text-align: center;
  color: #a5b4fc;
  background: rgba(99, 102, 241, 0.2);
  border-radius: 999px;
  border: 1px solid rgba(129, 140, 248, 0.35);
}

.friend-motto {
  margin-top: 12px;
  font-size: 13px;
  line-height: 1.6;
  text-align: center;
  color: rgba(203, 213, 245, 0.82);
}

.friend-ver {
  margin-top: 10px;
  font-size: 11px;
  line-height: 1.45;
  text-align: center;
  color: rgba(148, 163, 184, 0.58);
}

.friend-cta {
  margin-top: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px 18px;
  font-family: inherit;
  font-size: 14px;
  font-weight: 700;
  color: #0b1020;
  text-decoration: none;
  background: linear-gradient(135deg, rgba(224, 231, 255, 0.95), rgba(165, 180, 252, 0.88));
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.25);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
  cursor: pointer;
  transition:
    transform 0.2s ease,
    filter 0.2s ease;
}

.friend-cta:hover {
  transform: translateY(-2px);
  filter: brightness(1.05);
}

.friend-geek {
  margin-top: auto;
  padding-top: 20px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.friend-geek-title {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: rgba(148, 163, 184, 0.85);
  margin-bottom: 12px;
}

.friend-tags {
  list-style: none;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.friend-tag {
  padding: 6px 11px;
  font-size: 12px;
  font-weight: 500;
  color: rgba(226, 232, 255, 0.88);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.15);
}

.friend-middle {
  display: flex;
  flex-direction: column;
  gap: clamp(16px, 2.2vw, 20px);
  align-self: stretch;
  min-height: 0;
}

.friend-intro {
  position: relative;
  z-index: 0;
  padding: clamp(22px, 2.6vw, 30px);
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.friend-intro-badge {
  display: inline-block;
  padding: 5px 11px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: #a5b4fc;
  background: rgba(99, 102, 241, 0.22);
  border-radius: 8px;
  margin-bottom: 12px;
  width: fit-content;
}

.friend-intro-h2 {
  font-size: clamp(1.38rem, 2.6vw, 1.8rem);
  font-weight: 700;
  color: rgba(248, 250, 252, 0.95);
  line-height: 1.28;
  margin: 0 0 16px;
}

.friend-gradient-name {
  background: linear-gradient(120deg, #93c5fd 0%, #a78bfa 45%, #c4b5fd 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.friend-intro-body {
  display: flex;
  flex-direction: column;
  gap: 0.95rem;
}

.friend-intro-p {
  margin: 0;
  font-size: 14px;
  line-height: 1.78;
  color: rgba(214, 222, 235, 0.9);
  max-width: 56ch;
}

.friend-intro-p:first-of-type {
  font-size: 14.5px;
  color: rgba(226, 232, 245, 0.94);
}

.friend-subgrid {
  position: relative;
  z-index: 12;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: clamp(14px, 2vw, 18px);
}

.friend-mini {
  min-height: 140px;
  padding: 16px;
  text-decoration: none;
  color: inherit;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: flex-start;
  gap: 4px;
  transition:
    transform 0.2s ease,
    border-color 0.2s ease;
  overflow: hidden;
}

button.friend-mini {
  position: relative;
  z-index: 2;
  font: inherit;
  text-align: left;
  cursor: pointer;
  appearance: none;
  pointer-events: auto;
  -webkit-tap-highlight-color: transparent;
}

.friend-mini:hover {
  transform: translateY(-3px);
  border-color: rgba(129, 140, 248, 0.35);
}

.friend-mini--gallery {
  background-image:
    linear-gradient(180deg, rgba(15, 23, 42, 0.25) 0%, rgba(15, 23, 42, 0.78) 100%),
    var(--gal-cover);
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
}

.friend-mini--passion {
  background: v-bind(passionCardBg);
}

.friend-mini-label {
  font-size: 15px;
  font-weight: 700;
  color: #fff;
  text-shadow: 0 2px 12px rgba(0, 0, 0, 0.5);
}

.friend-mini-hint {
  font-size: 12px;
  color: rgba(226, 232, 240, 0.85);
  text-shadow: 0 1px 8px rgba(0, 0, 0, 0.45);
}

.friend-right {
  display: flex;
  flex-direction: column;
  gap: clamp(16px, 2.2vw, 20px);
  align-self: stretch;
  min-height: 0;
}

.friend-stats {
  padding: clamp(18px, 2vw, 24px);
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.friend-stat {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.friend-stat-value {
  font-size: clamp(1.35rem, 2.2vw, 1.65rem);
  font-weight: 800;
  background: linear-gradient(120deg, #e0e7ff, #c7d2fe);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.friend-stat-label {
  font-size: 12px;
  color: rgba(148, 163, 184, 0.9);
  line-height: 1.35;
}

.friend-stack {
  padding: clamp(18px, 2vw, 24px);
  flex: 1 1 auto;
  min-height: 0;
}

.friend-stack-title {
  font-size: 15px;
  font-weight: 700;
  margin-bottom: 14px;
  color: rgba(248, 250, 252, 0.95);
}

.friend-stack-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.friend-stack-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  font-size: 13px;
  line-height: 1.45;
  color: rgba(203, 213, 225, 0.9);
  padding: 8px 10px;
  border-radius: 10px;
  background: rgba(0, 0, 0, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.06);
  transition: background 0.2s ease;
}

.friend-stack-item:hover {
  background: rgba(99, 102, 241, 0.12);
}

.friend-stack-ic {
  flex-shrink: 0;
  font-family: var(--font-mono, monospace);
  font-size: 12px;
  color: #818cf8;
  opacity: 0.9;
}

.friend-foot {
  position: relative;
  z-index: 1;
  max-width: 1280px;
  margin: clamp(20px, 3vw, 32px) auto 0;
  padding: 12px 16px;
  font-size: 12px;
  line-height: 1.55;
  color: rgba(148, 163, 184, 0.65);
  text-align: center;
}

.friend-foot strong {
  color: rgba(199, 210, 254, 0.85);
  font-weight: 600;
}

/* —— 全屏图库灯箱 —— */
.gal-root {
  position: fixed;
  inset: 0;
  z-index: 200000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: max(12px, env(safe-area-inset-top)) max(12px, env(safe-area-inset-right))
    max(12px, env(safe-area-inset-bottom)) max(12px, env(safe-area-inset-left));
  box-sizing: border-box;
}

.gal-scrim {
  position: absolute;
  inset: 0;
  background: rgba(4, 6, 14, 0.78);
  /* 减弱模糊以降低大图切换时的合成开销 */
  backdrop-filter: blur(8px) saturate(1.08);
  -webkit-backdrop-filter: blur(8px) saturate(1.08);
}

.gal-shell {
  position: relative;
  z-index: 1;
  width: min(1120px, 100%);
  max-height: min(94vh, 920px);
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: clamp(14px, 2vw, 22px);
  border-radius: 20px;
  background: linear-gradient(165deg, rgba(18, 16, 32, 0.92) 0%, rgba(10, 12, 24, 0.94) 100%);
  border: 1px solid rgba(255, 255, 255, 0.12);
  box-shadow:
    0 24px 80px rgba(0, 0, 0, 0.55),
    inset 0 1px 0 rgba(255, 255, 255, 0.06);
}

.gal-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.gal-title {
  margin: 0;
  font-size: clamp(1.1rem, 2.2vw, 1.35rem);
  font-weight: 800;
  color: #f8fafc;
  letter-spacing: -0.02em;
}

.gal-sub {
  margin: 4px 0 0;
  font-size: 13px;
  color: rgba(165, 180, 252, 0.95);
}

.gal-close {
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  line-height: 1;
  color: rgba(226, 232, 240, 0.9);
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 12px;
  cursor: pointer;
  transition:
    background 0.2s ease,
    color 0.2s ease;
}

.gal-close:hover {
  background: rgba(248, 113, 113, 0.2);
  color: #fecaca;
}

.gal-stage {
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.gal-stage--tree {
  min-height: min(56vh, 560px);
}

.gal-photo-tree {
  flex: 1;
  min-height: 0;
  width: 100%;
}

.gal-hint {
  margin: 0;
  font-size: 11px;
  color: rgba(148, 163, 184, 0.55);
  text-align: center;
}

.gal-scrim-enter-active,
.gal-scrim-leave-active {
  transition: opacity 0.28s ease;
}

.gal-scrim-enter-active .gal-shell,
.gal-scrim-leave-active .gal-shell {
  transition:
    opacity 0.28s ease,
    transform 0.32s cubic-bezier(0.22, 1, 0.36, 1);
}

.gal-scrim-enter-from,
.gal-scrim-leave-to {
  opacity: 0;
}

.gal-scrim-enter-from .gal-shell,
.gal-scrim-leave-to .gal-shell {
  opacity: 0;
  transform: translateY(12px) scale(0.98);
}

@media (prefers-reduced-motion: reduce) {
  .gal-scrim-enter-active,
  .gal-scrim-leave-active,
  .gal-scrim-enter-active .gal-shell,
  .gal-scrim-leave-active .gal-shell {
    transition: none !important;
  }

  .gal-scrim-enter-from .gal-shell,
  .gal-scrim-leave-to .gal-shell {
    transform: none;
  }
}

.hr-welcome-root {
  position: fixed;
  inset: 0;
  z-index: 150000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: max(20px, env(safe-area-inset-top)) max(20px, env(safe-area-inset-right))
    max(20px, env(safe-area-inset-bottom)) max(20px, env(safe-area-inset-left));
  background: rgba(6, 4, 14, 0.55);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

.hr-welcome-card {
  width: 100%;
  max-width: 22rem;
  padding: 26px 24px 22px;
  border-radius: 18px;
  background: rgba(22, 18, 40, 0.92);
  border: 1px solid rgba(255, 255, 255, 0.12);
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.45);
  -webkit-backdrop-filter: blur(16px);
  backdrop-filter: blur(16px);
}

.hr-welcome-title {
  margin: 0 0 14px;
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 0.02em;
  color: rgba(248, 250, 255, 0.98);
  text-align: center;
}

.hr-welcome-body {
  margin: 0 0 22px;
  font-size: 14px;
  line-height: 1.75;
  color: rgba(214, 222, 235, 0.92);
  text-align: left;
}

.hr-welcome-btn {
  display: block;
  width: 100%;
  padding: 12px 16px;
  font: inherit;
  font-size: 14px;
  font-weight: 600;
  color: #0f172a;
  background: linear-gradient(135deg, rgba(224, 231, 255, 0.96), rgba(199, 210, 254, 0.9));
  border: 1px solid rgba(255, 255, 255, 0.22);
  border-radius: 12px;
  cursor: pointer;
  transition: filter 0.2s ease;
}

.hr-welcome-btn:hover {
  filter: brightness(1.05);
}

.hr-welcome-btn:focus-visible {
  outline: 2px solid rgba(147, 197, 253, 0.85);
  outline-offset: 2px;
}

.hr-welcome-enter-active,
.hr-welcome-leave-active {
  transition: opacity 0.3s ease;
}

.hr-welcome-enter-active .hr-welcome-card,
.hr-welcome-leave-active .hr-welcome-card {
  transition:
    opacity 0.3s ease,
    transform 0.34s cubic-bezier(0.22, 1, 0.36, 1);
}

.hr-welcome-enter-from,
.hr-welcome-leave-to {
  opacity: 0;
}

.hr-welcome-enter-from .hr-welcome-card,
.hr-welcome-leave-to .hr-welcome-card {
  opacity: 0;
  transform: translateY(10px) scale(0.98);
}

@media (prefers-reduced-motion: reduce) {
  .hr-welcome-enter-active,
  .hr-welcome-leave-active,
  .hr-welcome-enter-active .hr-welcome-card,
  .hr-welcome-leave-active .hr-welcome-card {
    transition: none !important;
  }

  .hr-welcome-enter-from .hr-welcome-card,
  .hr-welcome-leave-to .hr-welcome-card {
    transform: none;
  }
}

@media (max-width: 640px) {
  .gal-stage--tree {
    min-height: min(44vh, 420px);
  }
}

@media (max-width: 1024px) {
  .friend-grid {
    grid-template-columns: 1fr 1fr;
  }

  .friend-right {
    grid-column: 1 / -1;
    flex-direction: row;
    flex-wrap: wrap;
  }

  .friend-stats,
  .friend-stack {
    flex: 1;
    min-width: min(100%, 280px);
  }
}

@media (max-width: 640px) {
  .friend-grid {
    grid-template-columns: 1fr;
  }

  .friend-right {
    flex-direction: column;
  }

  .friend-subgrid {
    grid-template-columns: 1fr;
  }

  .friend-stats {
    grid-template-columns: 1fr 1fr;
  }
}
</style>
