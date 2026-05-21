<script setup lang="ts">
import { publicUrl } from '@/utils/publicAsset'
import { inject, ref } from 'vue'
import { visitorContextKey } from '../injectionKeys'
import type { VisitorRole } from '../visitorStorage'

const ctx = inject(visitorContextKey)!

const selectedRole = ref<VisitorRole | null>(null)
const name = ref('')
const err = ref('')

function pickRole(r: VisitorRole) {
  selectedRole.value = r
  err.value = ''
  if (r === 'hr') {
    name.value = '面试官'
  } else {
    name.value = ''
  }
}

function submit() {
  const r = selectedRole.value
  if (!r) {
    err.value = '请选择身份：HR 或 朋友'
    return
  }
  const n = name.value.trim()
  if (n.length < 1 || n.length > 24) {
    err.value = '称呼请填写 1～24 个字'
    return
  }
  err.value = ''
  ctx.completeVisitor({
    role: r,
    name: n.slice(0, 32),
    enteredAt: Date.now(),
  })
}
</script>

<template>
  <div class="gate" role="dialog" aria-modal="true" aria-labelledby="gate-title">
    <video class="gate-video" autoplay muted loop playsinline aria-hidden="true">
      <source :src="publicUrl('rr2.mp4')" type="video/mp4" />
    </video>
    <div class="gate-bg" aria-hidden="true" />
    <div class="gate-bg-blur" aria-hidden="true" />
    <div class="gate-streak" aria-hidden="true" />

    <div class="gate-panel">
      <div class="gate-form">
        <div class="gate-diamond" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <path d="M9 1l7 7-7 7-7-7 7-7z" fill="currentColor" />
          </svg>
        </div>
        <h1 id="gate-title" class="gate-h1">欢迎来访！</h1>
        <p class="gate-sub">请选择您的身份并输入姓名</p>

        <div class="gate-avatars" role="group" aria-label="选择身份（HR 或 朋友）">
          <div class="av-stack">
            <button
              type="button"
              class="av av--face"
              :class="{ 'is-on': selectedRole === 'hr' }"
              title="招聘方 / HR"
              @click="pickRole('hr')"
            >
              <span class="av-icon-wrap" aria-hidden="true">
                <svg class="av-svg" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="32" cy="32" r="28" fill="url(#av-hr-grad)" />
                  <!-- 公文包：职场 / 招聘方 -->
                  <path
                    d="M24 28.5Q32 17.5 40 28.5"
                    stroke="#f0e6c8"
                    stroke-width="2.3"
                    stroke-linecap="round"
                    fill="none"
                  />
                  <rect
                    x="16.5"
                    y="27.5"
                    width="31"
                    height="23"
                    rx="4"
                    fill="#1c2620"
                    stroke="#c9a44a"
                    stroke-width="2"
                  />
                  <path d="M16.5 34.5h31" stroke="#4a5c48" stroke-width="1.4" stroke-linecap="round" />
                  <rect x="27.5" y="38" width="9" height="7" rx="1.5" fill="#c9a44a" />
                  <line x1="32" y1="38" x2="32" y2="41.5" stroke="#5c4a28" stroke-width="1.2" stroke-linecap="round" />
                  <defs>
                    <linearGradient id="av-hr-grad" x1="16" y1="12" x2="48" y2="52" gradientUnits="userSpaceOnUse">
                      <stop stop-color="#3d5244" />
                      <stop offset="1" stop-color="#243028" />
                    </linearGradient>
                  </defs>
                </svg>
              </span>
              <span class="av-sr">HR 招聘方</span>
            </button>
            <span class="av-label" :class="{ 'is-on': selectedRole === 'hr' }">HR</span>
          </div>
          <div class="av-stack">
            <button
              type="button"
              class="av av--face"
              :class="{ 'is-on': selectedRole === 'friend' }"
              title="主人的朋友"
              @click="pickRole('friend')"
            >
              <span class="av-icon-wrap" aria-hidden="true">
                <svg class="av-svg" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="32" cy="32" r="28" fill="url(#av-fr-grad)" />
                  <circle cx="24" cy="27" r="8.5" fill="#3d5248" stroke="#c9a44a" stroke-width="1.6" />
                  <circle cx="40" cy="27" r="8.5" fill="#4a3d42" stroke="#c9a44a" stroke-width="1.6" />
                  <path
                    d="M19 43c5-7 21-7 26 0"
                    stroke="#e8d5a8"
                    stroke-width="2.2"
                    stroke-linecap="round"
                  />
                  <path
                    d="M32 35c-1.2 1.8-2.5 4.8-2.5 8.5h5c0-3.6-1.3-6.7-2.5-8.5Z"
                    fill="#c9a44a"
                    fill-opacity="0.35"
                  />
                  <path
                    d="M32 33.5c1.2-1.8 3.8-1.8 5 0 .6.9.5 2.1-.3 2.8l-2.2 2.4c-.4.4-1 .4-1.4 0l-2.2-2.4c-.8-.7-.9-1.9-.3-2.8Z"
                    fill="#b84a4a"
                    fill-opacity="0.85"
                  />
                  <defs>
                    <linearGradient id="av-fr-grad" x1="18" y1="14" x2="46" y2="52" gradientUnits="userSpaceOnUse">
                      <stop stop-color="#354238" />
                      <stop offset="1" stop-color="#1e2820" />
                    </linearGradient>
                  </defs>
                </svg>
              </span>
              <span class="av-sr">朋友</span>
            </button>
            <span class="av-label" :class="{ 'is-on': selectedRole === 'friend' }">朋友</span>
          </div>
        </div>

        <label class="gate-field">
          <span class="gate-field-label">
            <span class="gate-user-ic" aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z" />
              </svg>
            </span>
            用户姓名
          </span>
          <input
            v-model="name"
            type="text"
            class="gate-input"
            maxlength="24"
            autocomplete="nickname"
            placeholder="例如：Hm"
            @keydown.enter.prevent="submit"
          />
        </label>

        <p v-if="err" class="gate-err" role="alert">{{ err }}</p>

        <button type="button" class="gate-submit" @click="submit">
          <span>同步身份并登录</span>
          <span class="gate-arrow" aria-hidden="true">→</span>
        </button>

        <p class="gate-foot">如果您是老用户，可以尝试从本地找回</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* 登录框锚定：与背景图「骑士与右侧树干之间」红框区域对齐（大屏绝对定位） */
.gate {
  position: fixed;
  inset: 0;
  z-index: 10060;
  pointer-events: none;
  box-sizing: border-box;
}

.gate-video {
  position: absolute;
  inset: 0;
  z-index: 1;
  width: 100%;
  height: 100%;
  object-fit: cover;
  pointer-events: none;
}

.gate-bg {
  position: absolute;
  inset: 0;
  z-index: 0;
  background: transparent;
  pointer-events: none;
}

.gate-bg-blur {
  position: absolute;
  inset: 0;
  pointer-events: none;
  /* 左侧保留林间光感；右侧略收对比度，衬托登录框区域 */
  background: linear-gradient(
    95deg,
    rgba(22, 38, 28, 0.08) 0%,
    rgba(18, 32, 24, 0.05) 40%,
    rgba(12, 28, 22, 0.28) 68%,
    rgba(10, 22, 18, 0.42) 100%
  );
}

.gate-streak {
  position: absolute;
  inset: -20% -10% 40% -10%;
  pointer-events: none;
  background: linear-gradient(
    115deg,
    transparent 0%,
    rgba(220, 200, 140, 0.06) 30%,
    rgba(180, 210, 160, 0.05) 52%,
    rgba(255, 235, 190, 0.05) 68%,
    transparent 84%
  );
  filter: blur(36px);
  opacity: 0.5;
  transform: rotate(-6deg);
}

.gate-panel {
  --gate-moss: #7a9b6e;
  --gate-moss-deep: #3d5240;
  --gate-bark: #5c4a3a;
  --gate-gold: #c9a44a;
  --gate-gold-soft: rgba(201, 164, 74, 0.35);
  --gate-cream: #f2ebe0;
  --gate-sage: rgba(200, 215, 190, 0.88);
  position: absolute;
  z-index: 2;
  top: 46%;
  right: max(12px, calc(env(safe-area-inset-right, 0px) + clamp(40px, 5.8vw, 96px)));
  left: auto;
  width: min(392px, 36vw);
  max-width: calc(100vw - 24px - env(safe-area-inset-left, 0px) - env(safe-area-inset-right, 0px));
  padding: 0;
  box-sizing: border-box;
  transform: translateY(-50%);
  pointer-events: auto;
}

.gate-form {
  position: relative;
  width: 100%;
  max-width: 380px;
  padding: clamp(22px, 4vw, 34px) clamp(18px, 3.5vw, 28px) clamp(20px, 3.2vw, 28px);
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  border-radius: 20px;
  background: linear-gradient(
    168deg,
    rgba(32, 48, 38, 0.55) 0%,
    rgba(22, 38, 30, 0.68) 45%,
    rgba(16, 32, 26, 0.78) 100%
  );
  border: 1px solid rgba(130, 160, 120, 0.35);
  box-shadow:
    0 20px 48px rgba(8, 18, 12, 0.45),
    0 0 0 1px rgba(0, 0, 0, 0.2),
    inset 0 1px 0 rgba(200, 220, 185, 0.12),
    inset 0 -1px 0 rgba(0, 0, 0, 0.2);
  backdrop-filter: blur(18px) saturate(1.05);
  -webkit-backdrop-filter: blur(18px) saturate(1.05);
}

@media (max-width: 820px) {
  .gate {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: max(16px, env(safe-area-inset-top, 0px)) max(16px, env(safe-area-inset-right, 0px))
      max(16px, env(safe-area-inset-bottom, 0px)) max(16px, env(safe-area-inset-left, 0px));
  }

  .gate-bg {
    background-position: center;
  }

  .gate-panel {
    position: relative;
    top: auto;
    right: auto;
    transform: none;
    width: 100%;
    max-width: min(400px, 100%);
  }

  .gate-form {
    max-width: 100%;
    border-radius: 18px;
  }
}

@media (min-width: 821px) and (max-height: 720px) {
  .gate-panel {
    top: 44%;
  }
}

.gate-diamond {
  color: var(--gate-gold, #c9a44a);
  opacity: 0.92;
  margin-bottom: 12px;
  filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.35));
}

.gate-h1 {
  margin: 0 0 10px;
  font-size: clamp(1.42rem, 3.8vw, 1.75rem);
  font-weight: 800;
  color: var(--gate-cream, #f2ebe0);
  letter-spacing: -0.02em;
  line-height: 1.2;
  text-shadow:
    0 1px 2px rgba(0, 0, 0, 0.5),
    0 2px 20px rgba(20, 40, 28, 0.4);
}

.gate-sub {
  margin: 0 0 24px;
  max-width: 22em;
  font-size: 14px;
  color: var(--gate-sage, rgba(200, 215, 190, 0.88));
  line-height: 1.6;
}

.gate-avatars {
  display: flex;
  align-items: flex-start;
  justify-content: center;
  gap: clamp(22px, 5vw, 32px);
  margin-bottom: 26px;
}

.av-stack {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.av-label {
  font-size: 13px;
  font-weight: 600;
  color: rgba(190, 205, 180, 0.65);
  line-height: 1.2;
  user-select: none;
  transition: color 0.22s ease;
}

.av-label.is-on {
  color: #e8d5a8;
}

.av--face {
  position: relative;
  width: 72px;
  height: 72px;
  padding: 0;
  border: 2px solid rgba(110, 140, 100, 0.45);
  border-radius: 50%;
  cursor: pointer;
  background: linear-gradient(160deg, rgba(45, 62, 48, 0.75) 0%, rgba(28, 42, 34, 0.85) 100%);
  box-shadow:
    0 6px 18px rgba(0, 0, 0, 0.35),
    inset 0 1px 0 rgba(180, 200, 165, 0.15);
  transition:
    border-color 0.22s ease,
    transform 0.22s ease,
    box-shadow 0.22s ease;
}

.av--face:hover {
  transform: translateY(-3px);
  border-color: rgba(160, 190, 140, 0.55);
  box-shadow:
    0 12px 26px rgba(0, 0, 0, 0.38),
    inset 0 1px 0 rgba(200, 215, 185, 0.18);
}

.av--face:focus-visible {
  outline: none;
  box-shadow:
    0 0 0 2px rgba(12, 22, 16, 0.9),
    0 0 0 5px rgba(201, 164, 74, 0.45),
    0 8px 22px rgba(0, 0, 0, 0.3);
}

.av--face.is-on {
  border-color: rgba(201, 164, 74, 0.75);
  box-shadow:
    0 0 0 2px rgba(12, 22, 16, 0.65),
    0 0 0 5px var(--gate-gold-soft, rgba(201, 164, 74, 0.32)),
    0 10px 24px rgba(201, 164, 74, 0.15);
}

.av-icon-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  overflow: hidden;
}

.av-svg {
  width: 88%;
  height: 88%;
  display: block;
}

.av-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
}

.gate-field {
  width: 100%;
  max-width: 320px;
  text-align: left;
  margin-bottom: 6px;
}

.gate-field-label {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 12px;
  font-weight: 600;
  color: rgba(200, 215, 190, 0.78);
  margin-bottom: 9px;
}

.gate-user-ic {
  display: flex;
  color: var(--gate-gold, #c9a44a);
  opacity: 0.95;
}

.gate-input {
  width: 100%;
  box-sizing: border-box;
  padding: 15px 17px;
  font-size: 15px;
  font-family: var(--font-sans, inherit);
  color: #f5f0e8;
  background: rgba(8, 18, 14, 0.55);
  border: 1px solid rgba(95, 125, 88, 0.45);
  border-radius: 14px;
  outline: none;
  box-shadow:
    inset 0 2px 8px rgba(0, 0, 0, 0.35),
    inset 0 1px 0 rgba(120, 150, 105, 0.08);
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}

.gate-input::placeholder {
  color: rgba(175, 190, 165, 0.45);
}

.gate-input:hover {
  border-color: rgba(130, 165, 115, 0.55);
}

.gate-input:focus {
  border-color: rgba(201, 164, 74, 0.55);
  box-shadow:
    0 0 0 3px rgba(201, 164, 74, 0.18),
    inset 0 2px 8px rgba(0, 0, 0, 0.35),
    inset 0 1px 0 rgba(140, 170, 120, 0.1);
}

.gate-err {
  width: 100%;
  max-width: 320px;
  margin: 10px 0 0;
  font-size: 13px;
  color: #f0b8a8;
  text-align: left;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.45);
}

.gate-submit {
  width: 100%;
  max-width: 320px;
  margin-top: 20px;
  padding: 15px 22px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  font-size: 15px;
  font-weight: 700;
  font-family: inherit;
  color: #1c1810;
  border: none;
  border-radius: 999px;
  cursor: pointer;
  background: linear-gradient(
    135deg,
    #e8d9b0 0%,
    var(--gate-gold, #c9a44a) 42%,
    #9a7630 100%
  );
  box-shadow:
    0 4px 14px rgba(80, 60, 20, 0.4),
    0 12px 32px rgba(0, 0, 0, 0.28),
    inset 0 1px 0 rgba(255, 248, 220, 0.55);
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease,
    filter 0.2s ease;
}

.gate-submit:hover {
  transform: translateY(-2px);
  filter: brightness(1.05);
  box-shadow:
    0 6px 18px rgba(100, 75, 28, 0.45),
    0 16px 40px rgba(0, 0, 0, 0.32),
    inset 0 1px 0 rgba(255, 250, 230, 0.6);
}

.gate-submit:focus-visible {
  outline: none;
  box-shadow:
    0 0 0 3px rgba(12, 22, 16, 0.9),
    0 0 0 6px rgba(201, 164, 74, 0.5),
    0 12px 32px rgba(0, 0, 0, 0.28);
}

.gate-arrow {
  font-size: 1.1em;
  opacity: 0.95;
}

.gate-foot {
  margin: 18px 0 0;
  font-size: 12px;
  color: rgba(185, 200, 175, 0.55);
  line-height: 1.55;
  max-width: 20rem;
}

@media (prefers-reduced-motion: reduce) {
  .av--face,
  .gate-submit {
    transition: none;
  }

  .av--face:hover,
  .gate-submit:hover {
    transform: none;
  }
}
</style>
