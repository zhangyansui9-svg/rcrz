<script setup lang="ts">
/**
 * 「足迹与故事」全屏毛玻璃模态：去过的地方 / 愿望清单 / 朋友留言（留言持久化 localStorage）
 */
import {
  computed,
  inject,
  nextTick,
  onMounted,
  onUnmounted,
  ref,
  watch,
} from 'vue'
import { visitorContextKey } from '../injectionKeys'
import {
  VISITED_PLACES_SEED,
  WISHLIST_SEED,
  STORAGE_GUEST,
  STORAGE_WISHLIST_DONE,
  STORAGE_WISHLIST_REACTIONS,
  type WishFriendReaction,
} from '../data/footprintsStories'

const props = withDefaults(
  defineProps<{ modelValue: boolean }>(),
  { modelValue: false },
)
const emit = defineEmits<{ 'update:modelValue': [boolean] }>()

const visitorCtx = inject(visitorContextKey, null)

const visitedPlaces = VISITED_PLACES_SEED
const wishlistSeed = WISHLIST_SEED

/** 不用 Set：避免部分环境下模板/更新链路与 Vue patch 异常 */
const wishDoneIds = ref<string[]>([])
/** 朋友访客对每条愿望地的按钮反馈（本地持久化） */
const wishFriendReactions = ref<Partial<Record<string, WishFriendReaction>>>({})
const guestStories = ref<
  Array<{ id: string; name: string; message: string; ts: number }>
>([])

const guestName = ref('')
const guestMessage = ref('')
const toastVisible = ref(false)
const scrollRoot = ref<HTMLElement | null>(null)
const parallaxY = ref(0)

let toastTimer: ReturnType<typeof setTimeout> | null = null

function loadWishDone() {
  try {
    const raw = localStorage.getItem(STORAGE_WISHLIST_DONE)
    if (!raw) return
    const arr = JSON.parse(raw) as string[]
    wishDoneIds.value = Array.isArray(arr) ? [...arr] : []
  } catch {
    wishDoneIds.value = []
  }
}

function saveWishDone() {
  localStorage.setItem(STORAGE_WISHLIST_DONE, JSON.stringify(wishDoneIds.value))
}

function loadWishFriendReactions() {
  try {
    const raw = localStorage.getItem(STORAGE_WISHLIST_REACTIONS)
    if (!raw) {
      wishFriendReactions.value = {}
      return
    }
    const obj = JSON.parse(raw) as Record<string, unknown>
    const next: Partial<Record<string, WishFriendReaction>> = {}
    for (const [k, v] of Object.entries(obj)) {
      if (v === 'want' || v === 'praise' || v === 'dislike') next[k] = v
    }
    wishFriendReactions.value = next
  } catch {
    wishFriendReactions.value = {}
  }
}

function saveWishFriendReactions() {
  localStorage.setItem(
    STORAGE_WISHLIST_REACTIONS,
    JSON.stringify(wishFriendReactions.value),
  )
}

function toggleWishFriendReaction(id: string, reaction: WishFriendReaction) {
  const cur = wishFriendReactions.value[id]
  if (cur === reaction) {
    const copy = { ...wishFriendReactions.value }
    delete copy[id]
    wishFriendReactions.value = copy
  } else {
    wishFriendReactions.value = { ...wishFriendReactions.value, [id]: reaction }
  }
  saveWishFriendReactions()
}

function wishReactionActive(id: string, reaction: WishFriendReaction) {
  return wishFriendReactions.value[id] === reaction
}

function loadGuests() {
  try {
    const raw = localStorage.getItem(STORAGE_GUEST)
    if (!raw) {
      guestStories.value = []
      return
    }
    const arr = JSON.parse(raw) as Array<{
      id: string
      name: string
      message: string
      ts: number
    }>
    guestStories.value = Array.isArray(arr)
      ? arr.sort((a, b) => b.ts - a.ts)
      : []
  } catch {
    guestStories.value = []
  }
}

function saveGuests() {
  localStorage.setItem(STORAGE_GUEST, JSON.stringify(guestStories.value))
}

function close() {
  emit('update:modelValue', false)
}

function toggleWish(id: string) {
  const cur = wishDoneIds.value
  const i = cur.indexOf(id)
  wishDoneIds.value =
    i >= 0 ? cur.filter((x) => x !== id) : [...cur, id]
  saveWishDone()
}

function isWishDone(id: string) {
  return wishDoneIds.value.includes(id)
}

const wishStats = computed(() => {
  const total = wishlistSeed.length
  const done = wishlistSeed.filter((w) =>
    wishDoneIds.value.includes(w.id),
  ).length
  return { done, total }
})

/** 按愿望清单顺序列出被标记为「好评」的地点（本机 localStorage 汇总） */
const wishPraiseRanked = computed(() =>
  wishlistSeed.filter((w) => wishFriendReactions.value[w.id] === 'praise'),
)

/** 被标记为「不推荐」的地点 */
const wishDislikeRanked = computed(() =>
  wishlistSeed.filter((w) => wishFriendReactions.value[w.id] === 'dislike'),
)

const cityCount = computed(() => visitedPlaces.length)

function formatTs(ts: number) {
  try {
    const d = new Date(ts)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  } catch {
    return ''
  }
}

function avatarHue(name: string) {
  let h = 0
  for (let i = 0; i < name.length; i++) h = (h + name.charCodeAt(i) * 17) % 360
  return h
}

function submitGuest() {
  const name = guestName.value.trim() || '访客'
  const message = guestMessage.value.trim()
  if (!message) return

  const id =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`

  guestStories.value = [
    { id, name, message, ts: Date.now() },
    ...guestStories.value,
  ]
  saveGuests()
  guestMessage.value = ''
  toastVisible.value = true
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toastVisible.value = false
    toastTimer = null
  }, 2200)
}

function onScrollParallax() {
  const el = scrollRoot.value
  if (!el) return
  parallaxY.value = el.scrollTop * 0.06
}

function onKeydown(e: KeyboardEvent) {
  if (!props.modelValue) return
  if (e.key === 'Escape') {
    e.preventDefault()
    close()
  }
}

/** 模板里用计算属性，避免部分环境下 `props.xxx` 与 Teleport 组合时展示异常 */
const modalVisible = computed(() => props.modelValue)

watch(
  () => props.modelValue,
  (isOpen) => {
    if (isOpen) {
      loadWishDone()
      loadWishFriendReactions()
      loadGuests()
      guestName.value =
        visitorCtx?.session.value?.name?.trim() || guestName.value || ''
      nextTick(() => scrollRoot.value?.scrollTo(0, 0))
    }
  },
)

onMounted(() => {
  loadWishDone()
  loadWishFriendReactions()
  loadGuests()
  window.addEventListener('keydown', onKeydown, true)
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown, true)
  if (toastTimer) clearTimeout(toastTimer)
})
</script>

<template>
  <Teleport to="body">
    <!-- 避免 Transition + Teleport + v-if 在部分环境下产生 null vnode（控制台 flags 报错） -->
    <!-- data-lenis-prevent：朋友页 Lenis 处于 stop() 时仍会 wheel/touch preventDefault，导致内部无法滚动 -->
    <div
      v-if="modalVisible"
      class="fsm-root fsm-overlay fixed inset-0 flex h-[100dvh] max-h-[100dvh] w-full flex-col overflow-hidden"
      style="z-index: 2147483000"
      data-lenis-prevent
      role="dialog"
      aria-modal="true"
      aria-labelledby="fsm-title"
    >
        <!-- 背景层：视差 -->
        <div
          class="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#0f0824] via-[#1a0f35] to-[#080612]"
          :style="{ transform: `translateY(${parallaxY * 0.5}px)` }"
        />
        <div
          class="pointer-events-none absolute -left-32 top-1/4 h-96 w-96 rounded-full bg-purple-600/25 blur-[100px]"
          :style="{ transform: `translate(${parallaxY * -0.3}px, ${parallaxY}px)` }"
        />
        <div
          class="pointer-events-none absolute -right-24 bottom-1/4 h-80 w-80 rounded-full bg-indigo-500/20 blur-[90px]"
          :style="{ transform: `translate(${parallaxY * 0.4}px, ${parallaxY * -0.6}px)` }"
        />

        <!-- 顶栏 -->
        <header
          class="relative z-10 flex shrink-0 items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3 backdrop-blur-xl sm:px-6 sm:py-4"
          style="background: rgba(12, 8, 28, 0.55)"
        >
          <button
            type="button"
            class="inline-flex h-11 min-w-[44px] items-center justify-center rounded-xl border border-white/10 bg-white/5 px-4 text-sm font-medium text-slate-200 shadow-sm transition hover:border-white/15 hover:bg-white/10 active:scale-[0.97]"
            aria-label="返回"
            @click="close"
          >
            ← 返回
          </button>
          <h1
            id="fsm-title"
            class="bg-gradient-to-r from-violet-300 via-fuchsia-200 to-indigo-300 bg-clip-text text-center text-lg font-bold tracking-tight text-transparent sm:text-xl"
          >
            热爱生命
          </h1>
          <button
            type="button"
            class="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/5 text-lg leading-none text-slate-300 transition hover:border-white/20 hover:bg-white/10 active:scale-[0.95]"
            aria-label="关闭"
            @click="close"
          >
            ✕
          </button>
        </header>

        <!-- 可滚动主体 -->
        <div
          ref="scrollRoot"
          class="fsm-scroll relative z-10 min-h-0 flex-1 touch-pan-y overflow-y-scroll overflow-x-hidden overscroll-y-contain px-4 py-6 sm:px-6 sm:py-8"
          data-lenis-prevent
          @scroll.passive="onScrollParallax"
        >
          <div
            class="mx-auto grid max-w-[1400px] gap-6 lg:grid-cols-[minmax(0,252px)_minmax(0,1fr)_minmax(0,1fr)] lg:gap-6 lg:items-stretch"
          >
            <!-- 1 喜欢 top 榜（窄栏 + 紧凑卡片；与中、右栏统一顶对齐与等高） -->
            <section
              class="flex min-h-0 min-w-0 flex-col rounded-2xl border border-white/[0.08] bg-white/[0.04] p-5 shadow-glass backdrop-blur-2xl sm:p-6 lg:h-full"
              style="box-shadow: 0 8px 40px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.05)"
            >
              <h2 class="mb-5 shrink-0 text-base font-bold text-white sm:text-lg">
                喜欢top榜
              </h2>
              <ol class="relative shrink-0 space-y-3 border-l border-white/10 pl-4">
                <li
                  v-for="p in visitedPlaces"
                  :key="p.id"
                  class="relative"
                >
                  <span
                    class="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full border border-violet-400/80 bg-[#1a0f35] shadow-[0_0_8px_rgba(167,139,250,0.45)]"
                  />
                  <div
                    class="group overflow-hidden rounded-lg border border-white/[0.06] bg-black/20 shadow-md transition duration-300 hover:border-white/15 hover:shadow-glass-hover sm:hover:-translate-y-0.5"
                  >
                    <div class="relative aspect-[5/3] max-h-[112px] overflow-hidden sm:max-h-[120px]">
                      <img
                        :src="p.photo"
                        :alt="p.placeName"
                        class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        loading="lazy"
                      />
                      <div
                        class="absolute inset-0 flex items-end bg-gradient-to-t from-black/85 via-black/20 to-transparent p-2 opacity-0 transition duration-300 group-hover:opacity-100"
                      >
                        <p class="text-[11px] leading-relaxed text-white/95 line-clamp-4">
                          {{ p.reflection }}
                        </p>
                      </div>
                    </div>
                    <div class="p-2">
                      <p class="text-sm font-semibold leading-snug text-white">{{ p.placeName }}</p>
                      <p
                        v-if="p.dateLabel?.trim()"
                        class="mt-0.5 text-[11px] text-violet-200/70"
                      >
                        {{ p.dateLabel }}
                      </p>
                      <p class="mt-1 line-clamp-2 text-xs leading-snug text-slate-300/90 sm:hidden">
                        {{ p.reflection }}
                      </p>
                    </div>
                  </div>
                </li>
              </ol>
              <p
                class="mt-auto shrink-0 border-t border-white/[0.06] pt-4 text-center text-xs text-slate-400"
              >
                共收录
                <span class="font-semibold text-violet-300">{{ cityCount }}</span>
                项
              </p>
            </section>

            <!-- 2 愿望 -->
            <section
              class="flex min-h-0 min-w-0 flex-col rounded-2xl border border-white/[0.08] bg-white/[0.04] p-5 shadow-glass backdrop-blur-2xl sm:p-6 lg:h-full"
              style="box-shadow: 0 8px 40px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.05)"
            >
              <h2 class="mb-4 shrink-0 text-base font-bold text-white sm:text-lg">
                想去看看的地方
              </h2>
              <div
                class="fsm-wish-panel shrink-0 overflow-hidden rounded-xl border border-violet-400/25 bg-black/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] ring-1 ring-black/30"
                data-lenis-prevent
              >
                <div
                  class="flex items-center justify-between gap-2 border-b border-white/[0.08] px-3 py-2"
                >
                  <span class="text-[11px] font-medium text-slate-400">滚动清单</span>
                  <span class="text-[11px] text-violet-300/85">
                    共 {{ wishlistSeed.length }} 处 · 在此框内滑动
                  </span>
                </div>
                <ul
                  class="fsm-wish-scroll h-[min(288px,40vh)] space-y-2 overflow-y-auto overscroll-contain px-2 py-2 pr-1 sm:h-[min(320px,44vh)]"
                >
                  <li
                    v-for="w in wishlistSeed"
                    :key="w.id"
                    class="flex flex-col gap-2 rounded-lg border border-white/[0.06] bg-black/25 px-2.5 py-2.5 transition hover:border-white/12 sm:flex-row sm:items-center sm:justify-between sm:gap-2"
                    :class="isWishDone(w.id) ? 'opacity-[0.55]' : ''"
                  >
                  <label class="flex min-w-0 flex-1 cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      class="mt-1 h-4 w-4 shrink-0 rounded border-white/20 bg-white/5 text-violet-500 focus:ring-violet-500"
                      :checked="isWishDone(w.id)"
                      @change="toggleWish(w.id)"
                    />
                    <span class="text-lg leading-none opacity-80" aria-hidden="true"
                      >✦</span
                    >
                    <span class="min-w-0 flex-1">
                      <span
                        class="block font-medium text-slate-100"
                        :class="isWishDone(w.id) ? 'line-through text-slate-500' : ''"
                        >{{ w.placeName }}</span
                      >
                      <span class="mt-0.5 block text-xs text-slate-500"
                        >预计：{{ w.eta }}</span
                      >
                    </span>
                  </label>
                  <div
                    class="flex shrink-0 flex-wrap items-center justify-end gap-1.5 pl-7 sm:pl-0"
                    role="group"
                    :aria-label="`${w.placeName} · 你怎么看`"
                  >
                    <button
                      type="button"
                      class="rounded-lg border px-2 py-1 text-[11px] font-medium transition active:scale-[0.97]"
                      :class="
                        wishReactionActive(w.id, 'want')
                          ? 'border-sky-400/55 bg-sky-500/25 text-sky-100'
                          : 'border-white/12 bg-white/[0.06] text-slate-300 hover:border-white/20 hover:bg-white/10'
                      "
                      :aria-pressed="wishReactionActive(w.id, 'want')"
                      @click="toggleWishFriendReaction(w.id, 'want')"
                    >
                      想去
                    </button>
                    <button
                      type="button"
                      class="rounded-lg border px-2 py-1 text-[11px] font-medium transition active:scale-[0.97]"
                      :class="
                        wishReactionActive(w.id, 'praise')
                          ? 'border-emerald-400/55 bg-emerald-500/20 text-emerald-100'
                          : 'border-white/12 bg-white/[0.06] text-slate-300 hover:border-white/20 hover:bg-white/10'
                      "
                      :aria-pressed="wishReactionActive(w.id, 'praise')"
                      @click="toggleWishFriendReaction(w.id, 'praise')"
                    >
                      好评
                    </button>
                    <button
                      type="button"
                      class="rounded-lg border px-2 py-1 text-[11px] font-medium transition active:scale-[0.97]"
                      :class="
                        wishReactionActive(w.id, 'dislike')
                          ? 'border-rose-400/55 bg-rose-500/20 text-rose-100'
                          : 'border-white/12 bg-white/[0.06] text-slate-300 hover:border-white/20 hover:bg-white/10'
                      "
                      :aria-pressed="wishReactionActive(w.id, 'dislike')"
                      @click="toggleWishFriendReaction(w.id, 'dislike')"
                    >
                      不推荐
                    </button>
                  </div>
                  </li>
                </ul>
              </div>

              <!-- 好评 / 差评榜（紧跟滚动清单，填充中间栏下半区） -->
              <div class="mt-4 shrink-0 border-t border-white/[0.06] pt-4">
                <p class="mb-3 text-[11px] leading-relaxed text-slate-500">
                  根据上方清单里点的
                  <strong class="text-slate-400">好评</strong>
                  与
                  <strong class="text-slate-400">不推荐</strong>
                  汇总（当前浏览器内）。
                </p>
                <div class="grid gap-3 sm:grid-cols-2">
                  <div
                    class="rounded-xl border border-emerald-400/25 bg-emerald-950/25 p-3 backdrop-blur-sm"
                  >
                    <h3 class="mb-2.5 text-xs font-bold tracking-wide text-emerald-200/95">
                      好评榜
                    </h3>
                    <ol class="min-h-[4.5rem] space-y-1.5">
                      <li
                        v-for="(w, i) in wishPraiseRanked"
                        :key="w.id"
                        class="flex items-baseline gap-2 text-sm text-slate-100"
                      >
                        <span
                          class="inline-flex h-5 min-w-[1.25rem] shrink-0 items-center justify-center rounded bg-emerald-500/20 text-[11px] font-semibold tabular-nums text-emerald-200"
                          >{{ i + 1 }}</span
                        >
                        <span class="min-w-0 leading-snug">{{ w.placeName }}</span>
                      </li>
                      <li
                        v-if="wishPraiseRanked.length === 0"
                        class="flex min-h-[4.5rem] items-center justify-center rounded-lg border border-dashed border-emerald-500/15 bg-black/15 px-2 py-3 text-center text-xs text-slate-500"
                      >
                        还没有好评，在上方清单点个「好评」吧～
                      </li>
                    </ol>
                  </div>
                  <div
                    class="rounded-xl border border-rose-400/25 bg-rose-950/25 p-3 backdrop-blur-sm"
                  >
                    <h3 class="mb-2.5 text-xs font-bold tracking-wide text-rose-200/95">
                      差评榜
                    </h3>
                    <ol class="min-h-[4.5rem] space-y-1.5">
                      <li
                        v-for="(w, i) in wishDislikeRanked"
                        :key="w.id"
                        class="flex items-baseline gap-2 text-sm text-slate-100"
                      >
                        <span
                          class="inline-flex h-5 min-w-[1.25rem] shrink-0 items-center justify-center rounded bg-rose-500/20 text-[11px] font-semibold tabular-nums text-rose-200"
                          >{{ i + 1 }}</span
                        >
                        <span class="min-w-0 leading-snug">{{ w.placeName }}</span>
                      </li>
                      <li
                        v-if="wishDislikeRanked.length === 0"
                        class="flex min-h-[4.5rem] items-center justify-center rounded-lg border border-dashed border-rose-500/15 bg-black/15 px-2 py-3 text-center text-xs text-slate-500"
                      >
                        暂无「不推荐」，但愿列表里都是宝藏～
                      </li>
                    </ol>
                  </div>
                </div>
              </div>

              <div class="min-h-2 flex-1 shrink-0" aria-hidden="true" />
              <p
                class="mt-auto shrink-0 border-t border-white/[0.06] pt-4 text-center text-sm text-slate-400"
              >
                已完成
                <span class="font-semibold text-emerald-300/90">{{ wishStats.done }}</span>
                /
                <span class="text-slate-500">{{ wishStats.total }}</span>
                个目标
              </p>
            </section>

            <!-- 3 留言 -->
            <section
              class="flex min-h-0 min-w-0 flex-col rounded-2xl border border-white/[0.08] bg-white/[0.04] p-5 shadow-glass backdrop-blur-2xl sm:p-6 lg:h-full"
              style="box-shadow: 0 8px 40px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.05)"
            >
              <h2 class="mb-5 shrink-0 text-base font-bold text-white sm:text-lg">
                朋友的留言
              </h2>
              <ul class="mb-4 min-h-[min(28vh,200px)] flex-1 space-y-3 overflow-y-auto pr-1 sm:min-h-[min(32vh,240px)]">
                <li
                  v-for="g in guestStories"
                  :key="g.id"
                  class="rounded-xl border border-white/[0.06] bg-black/20 p-3 transition hover:border-white/10"
                >
                  <div class="flex gap-3">
                    <div
                      class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white shadow-inner"
                      :style="{
                        background: `linear-gradient(135deg, hsl(${avatarHue(g.name)}, 55%, 42%), hsl(${(avatarHue(g.name) + 40) % 360}, 45%, 28%))`,
                      }"
                    >
                      {{ g.name.slice(0, 1) }}
                    </div>
                    <div class="min-w-0 flex-1">
                      <div class="flex flex-wrap items-baseline justify-between gap-2">
                        <span class="font-semibold text-slate-100">{{ g.name }}</span>
                        <time
                          class="text-[11px] text-slate-500"
                          :datetime="new Date(g.ts).toISOString()"
                          >{{ formatTs(g.ts) }}</time
                        >
                      </div>
                      <p class="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-300">
                        {{ g.message }}
                      </p>
                    </div>
                  </div>
                </li>
                <li
                  v-if="guestStories.length === 0"
                  class="rounded-xl border border-dashed border-white/10 bg-black/10 py-10 text-center text-sm text-slate-500"
                >
                  还没有留言，做第一个吧～
                </li>
              </ul>

              <div class="shrink-0 space-y-3 border-t border-white/[0.06] pt-4">
                <input
                  v-model="guestName"
                  type="text"
                  maxlength="24"
                  placeholder="你的昵称"
                  class="w-full rounded-xl border border-white/10 bg-black/25 px-4 py-3 text-sm text-white placeholder:text-slate-500 outline-none ring-0 transition focus:border-violet-500/50 focus:bg-black/35"
                  autocomplete="nickname"
                />
                <textarea
                  v-model="guestMessage"
                  rows="3"
                  maxlength="500"
                  placeholder="随便写写，说我坏话也不是不行，让我知道了让我心痛通"
                  class="w-full resize-none rounded-xl border border-white/10 bg-black/25 px-4 py-3 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-violet-500/50 focus:bg-black/35"
                />
                <button
                  type="button"
                  class="w-full rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-900/30 transition hover:from-violet-500 hover:to-indigo-500 active:scale-[0.98]"
                  @click="submitGuest"
                >
                  提交留言
                </button>
              </div>
            </section>
          </div>
        </div>

      <!-- 成功提示（不用 Transition，减少嵌套 patch 异常） -->
      <div
        v-if="toastVisible"
        class="fsm-toast-pop pointer-events-none fixed bottom-8 left-1/2 -translate-x-1/2 rounded-full border border-emerald-400/30 bg-emerald-950/90 px-5 py-2.5 text-sm font-medium text-emerald-100 shadow-xl backdrop-blur-md"
        style="z-index: 2147483100"
      >
        已留下你的故事 ✓
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.fsm-scroll {
  -webkit-overflow-scrolling: touch;
}

.fsm-wish-scroll {
  -webkit-overflow-scrolling: touch;
  scrollbar-gutter: stable;
}

.fsm-overlay {
  font-family: Inter, 'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif;
  animation: fsmMountIn 0.38s cubic-bezier(0.22, 1, 0.36, 1) both;
}

@keyframes fsmMountIn {
  from {
    opacity: 0;
    transform: scale(0.97) translateY(12px);
  }
  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}

@keyframes fsmToastIn {
  from {
    opacity: 0;
    transform: translate(-50%, 10px);
  }
  to {
    opacity: 1;
    transform: translate(-50%, 0);
  }
}

.fsm-toast-pop {
  animation: fsmToastIn 0.32s ease both;
}

@media (prefers-reduced-motion: reduce) {
  .fsm-overlay {
    animation: none;
  }
  .fsm-toast-pop {
    animation: none;
  }
}
</style>
