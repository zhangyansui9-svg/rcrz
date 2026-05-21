<script setup lang="ts">
/**
 * 全屏「联系我」：顶栏五个渠道切换 + 中央毛玻璃详情（背景 sishisix.png）
 */
import { computed, onUnmounted, ref, watch } from 'vue'
import { publicUrl } from '@/utils/publicAsset'

const modalBg = `url("${publicUrl('sishisix.png')}") center / cover no-repeat`

const props = withDefaults(defineProps<{ modelValue: boolean }>(), { modelValue: false })
const emit = defineEmits<{ 'update:modelValue': [boolean] }>()

type ChannelId = 'wechat' | 'qq' | 'douyin' | 'email' | 'github'

interface Channel {
  id: ChannelId
  title: string
  subtitle: string
  identifierLabel: string
  identifier: string
  /** 可选：右侧跳转 */
  externalHref?: string
  /** 可选：二维码图片（public 路径） */
  qrSrc?: string
  /** 二维码下方展示名 */
  qrName?: string
  qrHint?: string
}

const channels: Channel[] = [
  {
    id: 'wechat',
    title: '微信',
    subtitle: 'WECHAT_CHANNEL_ACTIVE',
    identifierLabel: 'ACCESS_IDENTIFIER',
    identifier: 'HmPortfolio',
    qrName: 'Hm',
    qrHint: '添加时请备注来意',
  },
  {
    id: 'qq',
    title: 'QQ',
    subtitle: 'QQ_CHANNEL_ACTIVE',
    identifierLabel: 'ACCESS_IDENTIFIER',
    identifier: '123456789',
    externalHref: 'https://wpa.qq.com/msgrd?v=3&uin=123456789',
  },
  {
    id: 'douyin',
    title: '抖音',
    subtitle: 'DOUYIN_CHANNEL_ACTIVE',
    identifierLabel: 'ACCESS_IDENTIFIER',
    identifier: 'zsb20060216',
    externalHref: 'https://www.douyin.com/search/zsb20060216',
  },
  {
    id: 'email',
    title: '邮箱',
    subtitle: 'EMAIL_CHANNEL_ACTIVE',
    identifierLabel: 'ACCESS_IDENTIFIER',
    identifier: 'hm.portfolio@example.com',
    externalHref: 'mailto:hm.portfolio@example.com',
  },
  {
    id: 'github',
    title: 'GitHub',
    subtitle: 'GITHUB_CHANNEL_ACTIVE',
    identifierLabel: 'ACCESS_IDENTIFIER',
    identifier: 'hm-portfolio',
    externalHref: 'https://github.com/hm-portfolio',
  },
]

/** -1 表示尚未选择渠道，避免一打开就默认展示微信 */
const activeIndex = ref(-1)
const copied = ref(false)
let copyTimer: ReturnType<typeof setTimeout> | null = null

const activeChannel = computed(() => {
  const i = activeIndex.value
  if (i < 0 || i >= channels.length) return null
  return channels[i]!
})

watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      activeIndex.value = -1
      copied.value = false
    }
  },
)

function close() {
  emit('update:modelValue', false)
}

function onKeydown(e: KeyboardEvent) {
  if (!props.modelValue) return
  if (e.key === 'Escape') {
    e.preventDefault()
    close()
  }
}

async function copyIdentifier() {
  const ch = activeChannel.value
  if (!ch) return
  const text = ch.identifier
  try {
    await navigator.clipboard.writeText(text)
    copied.value = true
    if (copyTimer) clearTimeout(copyTimer)
    copyTimer = setTimeout(() => {
      copied.value = false
    }, 2200)
  } catch {
    /* 忽略 */
  }
}

function onIdRowClick(e: MouseEvent) {
  const t = e.target as HTMLElement | null
  if (t?.closest('.contact-me-copy')) return
  copyIdentifier()
}

watch(
  () => props.modelValue,
  (open) => {
    if (typeof document === 'undefined') return
    if (open) document.addEventListener('keydown', onKeydown)
    else document.removeEventListener('keydown', onKeydown)
  },
  { immediate: true },
)

onUnmounted(() => {
  if (typeof document !== 'undefined') document.removeEventListener('keydown', onKeydown)
  if (copyTimer) clearTimeout(copyTimer)
})
</script>

<template>
  <Teleport to="body">
    <Transition name="contact-me-fade">
      <div
        v-if="modelValue"
        class="contact-me-root"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="activeChannel ? 'contact-me-title' : 'contact-me-empty-title'"
        style="z-index: 2147483200"
      >
        <div class="contact-me-bg" aria-hidden="true" role="presentation" @click="close" />

        <header class="contact-me-top-strip">
            <button type="button" class="contact-me-back" @click="close">
              <span class="contact-me-back-icon" aria-hidden="true">←</span>
              <span class="sr-only">关闭</span>
            </button>

            <nav class="contact-me-nav" aria-label="联系方式切换">
            <button
              v-for="(ch, i) in channels"
              :key="ch.id"
              type="button"
              class="contact-me-icon-btn"
              :class="{ 'contact-me-icon-btn--active': activeIndex === i }"
              :style="{ '--enter-delay': `${40 + i * 55}ms` }"
              :aria-pressed="activeIndex === i"
              :aria-label="ch.title"
              @click="activeIndex = i"
            >
              <!-- 微信 -->
              <svg
                v-if="ch.id === 'wechat'"
                class="contact-me-svg"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  fill="currentColor"
                  d="M8.5 10a1 1 0 100-2 1 1 0 000 2zm7 0a1 1 0 100-2 1 1 0 000 2z"
                />
                <path
                  fill="currentColor"
                  fill-rule="evenodd"
                  d="M5.5 15.2c.5 2 2.6 3.5 5 3.8l-1 3.5 3.5-2.4c1.3.4 2.7.6 4 .6 4.4 0 8-3 8-6.7 0-3.3-3.1-6.2-7.3-6.8a7 7 0 00-12.2 4.6zm11.7-8.8c4 0 7.3 2.7 7.3 6 0 3.4-3.7 6.2-8.3 6.2-1.2 0-2.4-.2-3.5-.5l-4 2.7 1.4-4.8c-2.5-1-4.1-3-4.1-5.4 0-3.7 3.9-6.7 8.7-6.7z"
                  clip-rule="evenodd"
                />
              </svg>
              <!-- QQ -->
              <svg
                v-else-if="ch.id === 'qq'"
                class="contact-me-svg"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <ellipse cx="12" cy="14" rx="8" ry="7" fill="currentColor" opacity="0.95" />
                <ellipse cx="9" cy="12.5" rx="1.2" ry="1.6" fill="#fff" />
                <ellipse cx="15" cy="12.5" rx="1.2" ry="1.6" fill="#fff" />
                <ellipse cx="9" cy="12.5" rx="0.5" ry="0.7" fill="currentColor" />
                <ellipse cx="15" cy="12.5" rx="0.5" ry="0.7" fill="currentColor" />
                <path
                  fill="#fff"
                  d="M10 16.5c.8 1 2.2 1 3 0 .3-.4-.1-.8-.5-.6-.7.5-1.8.5-2.5 0-.4-.2-.8.2-.5.6z"
                />
              </svg>
              <!-- 抖音 -->
              <svg
                v-else-if="ch.id === 'douyin'"
                class="contact-me-svg"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  fill="currentColor"
                  d="M14 4h3a7 7 0 007 7v3a10 10 0 01-7-2.9V20h-3a7 7 0 01-7-7V7h3v11a4 4 0 004 4h1v-6.1A7 7 0 0114 4z"
                />
              </svg>
              <!-- 邮箱 -->
              <svg
                v-else-if="ch.id === 'email'"
                class="contact-me-svg"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  fill="currentColor"
                  fill-rule="evenodd"
                  d="M3 6a2 2 0 012-2h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2V6zm2 0l7 5 7-5H5zm14 2.2l-6.4 4.6a2 2 0 01-2.3 0L4 8.3V18h16V8.2z"
                  clip-rule="evenodd"
                />
              </svg>
              <!-- GitHub -->
              <svg
                v-else
                class="contact-me-svg"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  fill="currentColor"
                  fill-rule="evenodd"
                  d="M12 2C6.477 2 2 6.477 2 12c0 4.418 2.865 8.166 6.839 9.489.5.092.682-.217.682-.482 0-.237-.009-.866-.014-1.7-2.782.603-3.369-1.34-3.369-1.34-.454-1.156-1.11-1.464-1.11-1.464-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.831.092-.646.35-1.086.636-1.336-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.578 9.578 0 0112 6.836c.85.004 1.705.114 2.504.336 1.909-1.294 2.747-1.025 2.747-1.025.546 1.377.203 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .268.18.578.688.48C19.138 20.161 22 16.418 22 12c0-5.523-4.477-10-10-10z"
                  clip-rule="evenodd"
                />
              </svg>
            </button>
            </nav>
        </header>

        <div class="contact-me-stage">
            <div class="contact-me-panel-wrap">
          <div class="contact-me-panel">
            <Transition name="contact-panel" mode="out-in">
              <div v-if="!activeChannel" key="empty" class="contact-me-panel-body">
                <div class="contact-me-empty">
                  <div class="contact-me-empty-icon" aria-hidden="true">
                    <span class="contact-me-empty-dot" />
                    <span class="contact-me-empty-dot" />
                    <span class="contact-me-empty-dot" />
                  </div>
                  <p id="contact-me-empty-title" class="contact-me-empty-title">选择联系方式</p>
                  <p class="contact-me-empty-desc">点击顶部图标查看对应的账号或链接</p>
                </div>
                <p class="contact-me-footer">Portfolio · contact overlay · <kbd class="contact-me-kbd">Esc</kbd> 关闭</p>
              </div>

              <div v-else key="detail" class="contact-me-panel-body">
                <Transition name="contact-detail" mode="out-in" appear>
                  <div :key="activeChannel.id" class="contact-me-detail-inner">
                    <header class="contact-me-panel-head">
                      <p id="contact-me-title" class="contact-me-panel-title">{{ activeChannel.title }}</p>
                      <p class="contact-me-panel-sub">{{ activeChannel.subtitle }}</p>
                    </header>

                    <div
                      class="contact-me-id-row"
                      role="button"
                      tabindex="0"
                      title="点击整行复制"
                      @click="onIdRowClick"
                      @keydown.enter.prevent="copyIdentifier"
                      @keydown.space.prevent="copyIdentifier"
                    >
                      <div class="contact-me-id-label">{{ activeChannel.identifierLabel }}</div>
                      <div class="contact-me-id-value">
                        <span class="contact-me-id-text">{{ activeChannel.identifier }}</span>
                        <button
                          type="button"
                          class="contact-me-copy"
                          :class="{ 'contact-me-copy--ok': copied }"
                          aria-label="复制账号"
                          @click.stop="copyIdentifier"
                        >
                          <svg
                            v-if="!copied"
                            class="contact-me-copy-svg"
                            viewBox="0 0 24 24"
                            aria-hidden="true"
                          >
                            <path
                              fill="currentColor"
                              d="M16 1H4c-1.1 0-2 .9-2 2v12h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"
                            />
                          </svg>
                          <svg
                            v-else
                            class="contact-me-copy-svg contact-me-copy-svg--check"
                            viewBox="0 0 24 24"
                            aria-hidden="true"
                          >
                            <path
                              fill="currentColor"
                              d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"
                            />
                          </svg>
                        </button>
                      </div>
                      <p v-if="copied" class="contact-me-copied" role="status">已复制到剪贴板</p>
                    </div>

                    <div
                      v-if="activeChannel.qrSrc || activeChannel.qrName"
                      class="contact-me-qr-wrap"
                    >
                      <div class="contact-me-qr-card">
                        <div v-if="activeChannel.qrSrc" class="contact-me-qr-frame">
                          <img :src="activeChannel.qrSrc" alt="" class="contact-me-qr-img" />
                        </div>
                        <div v-else class="contact-me-qr-placeholder" aria-hidden="true">
                          <div class="contact-me-qr-fake" />
                        </div>
                        <p v-if="activeChannel.qrName" class="contact-me-qr-name">{{ activeChannel.qrName }}</p>
                        <p v-if="activeChannel.qrHint" class="contact-me-qr-hint">{{ activeChannel.qrHint }}</p>
                      </div>
                    </div>

                    <a
                      v-if="activeChannel.externalHref"
                      :href="activeChannel.externalHref"
                      class="contact-me-link"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span>打开链接</span>
                      <span class="contact-me-link-arrow" aria-hidden="true">→</span>
                    </a>
                  </div>
                </Transition>

                <p class="contact-me-footer">Portfolio · contact overlay · <kbd class="contact-me-kbd">Esc</kbd> 关闭</p>
              </div>
            </Transition>
          </div>
            </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.contact-me-root {
  position: fixed;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  justify-content: flex-start;
  padding: 0;
  box-sizing: border-box;
}

.contact-me-bg {
  position: absolute;
  inset: 0;
  background: v-bind(modalBg);
  z-index: 0;
  transform-origin: center center;
  animation: contact-bg-drift 32s ease-in-out infinite alternate;
}

.contact-me-bg::after {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse 120% 80% at 50% 20%, rgba(59, 130, 246, 0.08), transparent 55%),
    rgba(8, 10, 18, 0.38);
  pointer-events: none;
}

@keyframes contact-bg-drift {
  0% {
    transform: scale(1);
  }
  100% {
    transform: scale(1.07);
  }
}

.contact-me-top-strip {
  position: relative;
  z-index: 1;
  flex-shrink: 0;
  display: grid;
  grid-template-columns: 1fr;
  grid-template-rows: auto;
  align-items: center;
  padding-top: max(12px, env(safe-area-inset-top));
  padding-bottom: 10px;
  padding-left: max(12px, env(safe-area-inset-left));
  padding-right: max(12px, env(safe-area-inset-right));
  min-height: 56px;
  box-sizing: border-box;
  pointer-events: none;
}

.contact-me-back {
  grid-area: 1 / 1;
  justify-self: start;
  align-self: center;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  font-size: 13px;
  font-weight: 600;
  color: rgba(15, 23, 42, 0.9);
  background: rgba(186, 230, 253, 0.92);
  border: 1px solid rgba(255, 255, 255, 0.35);
  border-radius: 999px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
  cursor: pointer;
  transition:
    filter 0.22s ease,
    transform 0.22s cubic-bezier(0.34, 1.4, 0.64, 1),
    box-shadow 0.22s ease;
  pointer-events: auto;
}

.contact-me-back:hover {
  filter: brightness(1.06);
  transform: translateX(-2px);
  box-shadow: 0 6px 22px rgba(0, 0, 0, 0.18);
}

.contact-me-back:active {
  transform: translateX(-1px) scale(0.97);
}

.contact-me-back-icon {
  font-size: 16px;
  line-height: 1;
}

.contact-me-nav {
  grid-area: 1 / 1;
  justify-self: center;
  align-self: center;
  z-index: 1;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
  pointer-events: auto;
}

.contact-me-stage {
  position: relative;
  z-index: 1;
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 8px max(16px, env(safe-area-inset-right)) max(16px, env(safe-area-inset-bottom))
    max(16px, env(safe-area-inset-left));
  overflow-y: auto;
  pointer-events: none;
}

.contact-me-panel-wrap {
  width: min(440px, 100%);
  max-height: 100%;
  pointer-events: auto;
}

.contact-me-icon-btn {
  position: relative;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #fff;
  color: #0f172a;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.12);
  transition:
    background 0.28s cubic-bezier(0.34, 1.4, 0.64, 1),
    color 0.28s ease,
    transform 0.2s cubic-bezier(0.34, 1.4, 0.64, 1),
    box-shadow 0.25s ease;
  animation: contact-icon-pop 0.62s cubic-bezier(0.34, 1.45, 0.64, 1) both;
  animation-delay: var(--enter-delay, 0ms);
}

.contact-me-icon-btn:hover {
  transform: translateY(-3px) scale(1.06);
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.18);
}

.contact-me-icon-btn:active {
  transform: translateY(-1px) scale(0.96);
}

.contact-me-icon-btn:focus-visible {
  outline: 2px solid rgba(147, 197, 253, 0.95);
  outline-offset: 3px;
}

.contact-me-icon-btn--active {
  background: #0f172a;
  color: #fff;
  box-shadow:
    0 6px 20px rgba(0, 0, 0, 0.35),
    0 0 0 1px rgba(255, 255, 255, 0.12);
}

.contact-me-icon-btn--active::after {
  content: '';
  position: absolute;
  inset: -5px;
  border-radius: 50%;
  border: 2px solid rgba(147, 197, 253, 0.45);
  opacity: 0.85;
  animation: contact-ring-pulse 2.4s ease-out infinite;
  pointer-events: none;
}

@keyframes contact-icon-pop {
  0% {
    opacity: 0;
    transform: translateY(14px) scale(0.65);
  }
  100% {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes contact-ring-pulse {
  0%,
  100% {
    transform: scale(1);
    opacity: 0.55;
  }
  50% {
    transform: scale(1.08);
    opacity: 0.2;
  }
}

.contact-me-svg {
  width: 24px;
  height: 24px;
  transition: transform 0.35s cubic-bezier(0.34, 1.4, 0.64, 1);
}

.contact-me-icon-btn:hover .contact-me-svg {
  transform: rotate(-6deg) scale(1.05);
}

.contact-me-icon-btn--active:hover .contact-me-svg {
  transform: rotate(0deg) scale(1.03);
}

.contact-me-panel {
  width: 100%;
  padding: clamp(20px, 4vw, 28px);
  border-radius: 24px;
  background: rgba(15, 17, 28, 0.58);
  border: 1px solid rgba(255, 255, 255, 0.12);
  box-shadow: 0 24px 48px rgba(0, 0, 0, 0.35);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
  display: flex;
  flex-direction: column;
  gap: 18px;
  overflow-y: auto;
  transition:
    border-color 0.35s ease,
    box-shadow 0.35s ease;
}

.contact-me-panel:hover {
  border-color: rgba(255, 255, 255, 0.16);
  box-shadow:
    0 28px 56px rgba(0, 0, 0, 0.42),
    0 0 0 1px rgba(147, 197, 253, 0.06);
}

.contact-me-panel-body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 0;
}

.contact-me-detail-inner {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.contact-me-detail-inner > .contact-me-panel-head {
  animation: contact-stagger-up 0.48s cubic-bezier(0.22, 1, 0.36, 1) backwards;
  animation-delay: 0.04s;
}

.contact-me-detail-inner > .contact-me-id-row {
  animation: contact-stagger-up 0.48s cubic-bezier(0.22, 1, 0.36, 1) backwards;
  animation-delay: 0.1s;
}

.contact-me-detail-inner > .contact-me-qr-wrap {
  animation: contact-stagger-up 0.52s cubic-bezier(0.22, 1, 0.36, 1) backwards;
  animation-delay: 0.16s;
}

.contact-me-detail-inner > .contact-me-link {
  animation: contact-stagger-up 0.52s cubic-bezier(0.22, 1, 0.36, 1) backwards;
  animation-delay: 0.22s;
}

@keyframes contact-stagger-up {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.contact-me-empty {
  text-align: center;
  padding: clamp(12px, 3vw, 24px) 8px;
}

.contact-me-empty-title {
  margin: 0;
  font-size: clamp(22px, 4.5vw, 28px);
  font-weight: 700;
  color: rgba(248, 250, 252, 0.96);
}

.contact-me-empty-desc {
  margin: 12px 0 0;
  font-size: 14px;
  line-height: 1.55;
  color: rgba(148, 163, 184, 0.88);
}

.contact-me-empty-icon {
  display: flex;
  justify-content: center;
  gap: 10px;
  margin-bottom: 6px;
}

.contact-me-empty-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: linear-gradient(135deg, rgba(147, 197, 253, 0.95), rgba(129, 140, 248, 0.85));
  box-shadow: 0 0 12px rgba(147, 197, 253, 0.35);
  animation: contact-dot-bounce 1.25s ease-in-out infinite;
}

.contact-me-empty-dot:nth-child(2) {
  animation-delay: 0.15s;
}

.contact-me-empty-dot:nth-child(3) {
  animation-delay: 0.3s;
}

@keyframes contact-dot-bounce {
  0%,
  100% {
    transform: translateY(0);
    opacity: 0.55;
  }
  50% {
    transform: translateY(-8px);
    opacity: 1;
  }
}

.contact-me-kbd {
  display: inline-block;
  padding: 2px 7px;
  font-size: 10px;
  font-weight: 700;
  font-family: ui-monospace, monospace;
  color: rgba(226, 232, 240, 0.85);
  background: rgba(0, 0, 0, 0.35);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 6px;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
}

.contact-me-panel-head {
  text-align: center;
}

.contact-me-panel-title {
  margin: 0;
  font-size: clamp(26px, 5vw, 32px);
  font-weight: 700;
  color: #fff;
  letter-spacing: 0.02em;
}

.contact-me-panel-sub {
  margin: 6px 0 0;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: rgba(226, 232, 240, 0.45);
}

.contact-me-id-row {
  position: relative;
  padding: 14px 16px;
  border-radius: 14px;
  background: rgba(0, 0, 0, 0.28);
  border: 1px solid rgba(255, 255, 255, 0.08);
  cursor: pointer;
  outline: none;
  transition:
    background 0.28s ease,
    border-color 0.28s ease,
    transform 0.22s cubic-bezier(0.34, 1.4, 0.64, 1),
    box-shadow 0.28s ease;
}

.contact-me-id-row:hover {
  background: rgba(59, 130, 246, 0.12);
  border-color: rgba(147, 197, 253, 0.28);
  box-shadow: 0 0 0 1px rgba(147, 197, 253, 0.12);
}

.contact-me-id-row:active {
  transform: scale(0.992);
}

.contact-me-id-row:focus-visible {
  border-color: rgba(147, 197, 253, 0.55);
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.25);
}

.contact-me-id-label {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: rgba(148, 163, 184, 0.75);
  margin-bottom: 8px;
}

.contact-me-id-value {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.contact-me-id-text {
  font-size: 15px;
  font-weight: 600;
  color: rgba(248, 250, 252, 0.96);
  word-break: break-all;
}

.contact-me-copy {
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  border: none;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.08);
  color: rgba(226, 232, 240, 0.9);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition:
    background 0.25s ease,
    transform 0.35s cubic-bezier(0.34, 1.6, 0.64, 1),
    color 0.25s ease;
}

.contact-me-copy:hover {
  background: rgba(255, 255, 255, 0.18);
  transform: scale(1.06);
}

.contact-me-copy:active {
  transform: scale(0.94);
}

.contact-me-copy--ok {
  background: rgba(34, 197, 94, 0.22);
  color: rgba(187, 247, 208, 0.98);
}

.contact-me-copy-svg {
  width: 18px;
  height: 18px;
}

.contact-me-copy-svg--check {
  animation: contact-check-pop 0.45s cubic-bezier(0.34, 1.6, 0.64, 1);
}

@keyframes contact-check-pop {
  0% {
    transform: scale(0.2) rotate(-45deg);
    opacity: 0;
  }
  100% {
    transform: scale(1) rotate(0deg);
    opacity: 1;
  }
}

.contact-me-copied {
  position: absolute;
  right: 16px;
  bottom: -22px;
  margin: 0;
  font-size: 12px;
  font-weight: 600;
  color: rgba(125, 211, 252, 0.98);
  animation: contact-toast-in 0.35s cubic-bezier(0.22, 1, 0.36, 1);
}

@keyframes contact-toast-in {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.contact-me-qr-wrap {
  display: flex;
  justify-content: center;
}

.contact-me-qr-card {
  width: 100%;
  max-width: 260px;
  padding: 20px 18px 16px;
  border-radius: 18px;
  background: linear-gradient(165deg, #6366f1 0%, #3b82f6 45%, #1d4ed8 100%);
  border: 2px solid rgba(255, 255, 255, 0.85);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.25);
  text-align: center;
  transition:
    transform 0.35s cubic-bezier(0.34, 1.35, 0.64, 1),
    box-shadow 0.35s ease;
}

.contact-me-qr-card:hover {
  transform: translateY(-4px) scale(1.02);
  box-shadow: 0 18px 40px rgba(37, 99, 235, 0.45);
}

.contact-me-qr-frame {
  display: flex;
  justify-content: center;
}

.contact-me-qr-img {
  width: 160px;
  height: 160px;
  border-radius: 50%;
  object-fit: cover;
  background: #fff;
}

.contact-me-qr-placeholder {
  display: flex;
  justify-content: center;
}

.contact-me-qr-fake {
  width: 160px;
  height: 160px;
  border-radius: 50%;
  background: #fff;
  background-image: repeating-linear-gradient(
      90deg,
      #1e293b 0px,
      #1e293b 6px,
      transparent 6px,
      transparent 12px
    ),
    repeating-linear-gradient(#1e293b 0px, #1e293b 6px, #fff 6px, #fff 12px);
  background-size:
    100% 100%,
    100% 100%;
  opacity: 0.85;
}

.contact-me-qr-name {
  margin: 14px 0 0;
  font-size: 17px;
  font-weight: 700;
  color: #fff;
}

.contact-me-qr-hint {
  margin: 6px 0 0;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.82);
}

.contact-me-link {
  align-self: center;
  margin-top: 4px;
  padding: 10px 22px;
  font-size: 13px;
  font-weight: 600;
  color: rgba(191, 219, 254, 0.98);
  text-decoration: none;
  border-radius: 999px;
  border: 1px solid rgba(147, 197, 253, 0.35);
  background: rgba(59, 130, 246, 0.15);
  display: inline-flex;
  align-items: center;
  gap: 8px;
  transition:
    background 0.28s ease,
    transform 0.28s cubic-bezier(0.34, 1.4, 0.64, 1),
    border-color 0.28s ease,
    box-shadow 0.28s ease;
}

.contact-me-link:hover {
  background: rgba(59, 130, 246, 0.32);
  transform: translateY(-2px);
  border-color: rgba(147, 197, 253, 0.55);
  box-shadow: 0 10px 28px rgba(37, 99, 235, 0.28);
}

.contact-me-link:active {
  transform: translateY(0) scale(0.98);
}

.contact-me-link-arrow {
  display: inline-block;
  transition: transform 0.32s cubic-bezier(0.34, 1.4, 0.64, 1);
}

.contact-me-link:hover .contact-me-link-arrow {
  transform: translateX(5px);
}

.contact-me-footer {
  margin: 8px 0 0;
  text-align: center;
  font-size: 11px;
  color: rgba(148, 163, 184, 0.45);
}

.contact-me-fade-enter-active {
  transition:
    opacity 0.38s cubic-bezier(0.22, 1, 0.36, 1),
    transform 0.42s cubic-bezier(0.22, 1, 0.36, 1);
}

.contact-me-fade-leave-active {
  transition:
    opacity 0.28s ease,
    transform 0.28s ease;
}

.contact-me-fade-enter-from {
  opacity: 0;
  transform: scale(0.97);
}

.contact-me-fade-leave-to {
  opacity: 0;
  transform: scale(1.02);
}

.contact-panel-enter-active,
.contact-panel-leave-active {
  transition:
    opacity 0.34s cubic-bezier(0.22, 1, 0.36, 1),
    transform 0.38s cubic-bezier(0.22, 1, 0.36, 1);
}

.contact-panel-enter-from {
  opacity: 0;
  transform: translateY(18px);
}

.contact-panel-leave-to {
  opacity: 0;
  transform: translateY(-12px);
}

.contact-detail-enter-active,
.contact-detail-leave-active {
  transition:
    opacity 0.28s cubic-bezier(0.22, 1, 0.36, 1),
    transform 0.32s cubic-bezier(0.22, 1, 0.36, 1);
}

.contact-detail-enter-from {
  opacity: 0;
  transform: translateX(16px);
}

.contact-detail-leave-to {
  opacity: 0;
  transform: translateX(-12px);
}

@media (prefers-reduced-motion: reduce) {
  .contact-me-bg {
    animation: none;
  }

  .contact-me-icon-btn,
  .contact-me-icon-btn--active::after {
    animation: none;
    animation-delay: 0ms !important;
  }

  .contact-me-empty-dot {
    animation: none;
    opacity: 0.85;
  }

  .contact-me-detail-inner > .contact-me-panel-head,
  .contact-me-detail-inner > .contact-me-id-row,
  .contact-me-detail-inner > .contact-me-qr-wrap,
  .contact-me-detail-inner > .contact-me-link {
    animation: none !important;
  }

  .contact-me-fade-enter-active,
  .contact-me-fade-leave-active,
  .contact-panel-enter-active,
  .contact-panel-leave-active,
  .contact-detail-enter-active,
  .contact-detail-leave-active {
    transition: opacity 0.2s ease;
  }

  .contact-me-fade-enter-from,
  .contact-me-fade-leave-to,
  .contact-panel-enter-from,
  .contact-panel-leave-to,
  .contact-detail-enter-from,
  .contact-detail-leave-to {
    transform: none;
  }

  .contact-me-svg,
  .contact-me-link-arrow {
    transition: none;
  }

  .contact-me-icon-btn:hover,
  .contact-me-icon-btn--active:hover .contact-me-svg {
    transform: none;
  }

  .contact-me-qr-card:hover {
    transform: none;
  }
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
