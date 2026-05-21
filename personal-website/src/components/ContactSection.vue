<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { publicUrl } from '@/utils/publicAsset'

const sectionBg = `url("${publicUrl('sishisix.png')}")`
const sectionRef = ref<HTMLDivElement | null>(null)
const copied = ref(false)
const copyHint = ref('')
let copyTimer: ReturnType<typeof setTimeout> | null = null

const contacts = [
  {
    label: '邮箱',
    value: 'hm.portfolio@example.com',
    href: 'mailto:hm.portfolio@example.com',
    copyable: true,
  },
  {
    label: '电话',
    value: '13966777771',
    href: 'tel:13966777771',
    copyable: true,
  },
]

onMounted(() => {
  if (!sectionRef.value) return
  gsap.from('.contact-panel', {
    scrollTrigger: { trigger: sectionRef.value, start: 'top 85%' },
    y: 18,
    opacity: 0,
    stagger: 0.1,
    duration: 0.5,
    ease: 'power2.out',
  })
})

async function copyText(text: string, label: string) {
  try {
    await navigator.clipboard.writeText(text)
    copied.value = true
    copyHint.value = label === '邮箱' ? '已复制邮箱到剪贴板' : '已复制号码到剪贴板'
    if (copyTimer) clearTimeout(copyTimer)
    copyTimer = setTimeout(() => {
      copied.value = false
      copyHint.value = ''
    }, 2200)
  } catch {
    /* 忽略无权限环境 */
  }
}

onUnmounted(() => {
  if (copyTimer) clearTimeout(copyTimer)
})
</script>

<template>
  <section ref="sectionRef" id="contact" class="section">
    <div class="container">
      <span class="section-label">联系方式</span>
      <h2 class="section-title">Contact</h2>

      <p v-if="copied && copyHint" class="copy-toast" role="status">{{ copyHint }}</p>

      <div class="contact-list">
        <div v-for="item in contacts" :key="item.label" class="contact-panel">
          <div class="contact-row">
            <a :href="item.href" class="contact-item">
              <span class="contact-label">{{ item.label }}</span>
              <span class="contact-value">{{ item.value }}</span>
            </a>
            <button
              v-if="item.copyable"
              type="button"
              class="copy-btn"
              @click="copyText(item.value, item.label)"
            >
              复制
            </button>
          </div>
        </div>
      </div>

      <p class="contact-footer">期待与您的交流与合作</p>
    </div>
  </section>
</template>

<style scoped>
.section {
  padding: clamp(2rem, 5vh, 3.25rem) 0 max(2.5rem, calc(env(safe-area-inset-bottom, 0px) + 2rem));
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

.copy-toast {
  font-size: 13px;
  color: rgba(147, 197, 253, 0.95);
  margin: -24px 0 20px;
  animation: toast-in 0.35s var(--ease-smooth);
}

@keyframes toast-in {
  from {
    opacity: 0;
    transform: translateY(-6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.contact-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
  width: 100%;
  max-width: 520px;
  min-width: 0;
}

.contact-panel {
  border-radius: var(--radius-md);
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.08);
  -webkit-backdrop-filter: blur(10px);
  backdrop-filter: blur(10px);
  overflow: hidden;
  transition:
    transform 0.35s var(--ease-smooth),
    border-color 0.35s var(--ease-smooth),
    box-shadow 0.35s var(--ease-smooth),
    background 0.35s ease;
}

.contact-panel:focus-within {
  border-color: rgba(147, 197, 253, 0.22);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.2);
  background: rgba(255, 255, 255, 0.08);
}

@media (hover: hover) and (pointer: fine) {
  .contact-panel:hover {
    transform: translateY(-3px) translateX(2px);
    border-color: rgba(147, 197, 253, 0.22);
    box-shadow: 0 14px 36px rgba(0, 0, 0, 0.22);
    background: rgba(255, 255, 255, 0.08);
  }

  .contact-panel:focus-within {
    transform: translateY(-2px) translateX(1px);
  }
}

.contact-row {
  display: flex;
  align-items: stretch;
  gap: 12px;
  min-width: 0;
  width: 100%;
  padding: 0 4px;
}

.contact-item {
  flex: 1;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding: 18px 14px 18px 18px;
  min-width: 0;
  /* 避免继承 body 深色系，在深色背景上「看不见」 */
  color: rgba(255, 255, 255, 0.95);
  text-decoration: none;
  transition: padding-left 0.25s var(--ease-smooth);
}

@media (hover: hover) and (pointer: fine) {
  .contact-item:hover {
    padding-left: 6px;
  }
}

.contact-item:visited {
  color: rgba(255, 255, 255, 0.95);
}

.contact-label {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.55);
  font-weight: var(--fw-medium);
  flex-shrink: 0;
}

.contact-value {
  flex: 1;
  min-width: 0;
  font-size: 15px;
  color: rgba(255, 255, 255, 0.95);
  font-weight: var(--fw-medium);
  text-align: right;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.copy-btn {
  align-self: center;
  flex-shrink: 0;
  margin-right: 10px;
  font-size: 12px;
  font-weight: var(--fw-medium);
  padding: 6px 12px;
  border-radius: var(--radius-full);
  color: rgba(255, 255, 255, 0.85);
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.12);
  transition:
    background 0.25s var(--ease-smooth),
    transform 0.2s var(--ease-smooth),
    border-color 0.25s ease;
}

@media (hover: hover) and (pointer: fine) {
  .copy-btn:hover {
    background: rgba(96, 165, 250, 0.25);
    border-color: rgba(147, 197, 253, 0.35);
    transform: scale(1.04);
  }
}

.copy-btn:active {
  transform: scale(0.98);
}

.contact-footer {
  margin-top: 48px;
  font-size: 14px;
  color: rgba(255, 255, 255, 0.4);
}

.copy-btn:focus-visible {
  outline: 2px solid rgba(147, 197, 253, 0.65);
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  .copy-toast {
    animation: none;
  }

  .contact-panel,
  .contact-item,
  .copy-btn {
    transition-duration: 0.01ms;
  }
}
</style>
