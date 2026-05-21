<script setup lang="ts">
/**
 * PhotoTree.vue — Vue3 + Three.js 3D 旋转树照片墙
 * 用法：<PhotoTree :photos="['/a.jpg','/b.jpg']" />；不传则使用内置占位图。
 */
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

// ==================== 可调整参数（集中修改这里）====================
/** 树绕 Y 轴自转角速度（弧度/秒），数值越小越慢 */
const TREE_ROT_SPEED = 0.12

/** 照片公转基础角速度（弧度/秒），整体比树稍快时可设为树的 ~1.5～2 倍 */
const PHOTO_ORBIT_BASE_SPEED = 0.22

/** 单张照片显示宽度（Three.js 世界单位），高度按比例随纹理 */
const PHOTO_WORLD_WIDTH = 0.55

/** 轨道半径：离树中心的最小、最大距离（世界单位），照片会在此区间内分层 */
const ORBIT_RADIUS_MIN = 1.35
const ORBIT_RADIUS_MAX = 2.45

/** 照片上圆角占短边的比例（0～0.5），越大圆角越明显 */
const PHOTO_CORNER_RATIO = 0.12

/** 画布纹理分辨率上限（单边像素），越大越清晰但占显存；30 张建议 256～384 */
const PHOTO_TEX_MAX_SIZE = 320

/** 照片白色边框宽度（纹理像素） */
const PHOTO_BORDER_PX = 6

/** 场景雾色与远处融合（可选弱化边缘闪烁） */
const SCENE_FOG_NEAR = 6
const SCENE_FOG_FAR = 14

const props = withDefaults(
  defineProps<{
    /** 图片 URL 列表，最多建议使用 30 张以内 */
    photos?: string[]
    /**
     * default：页面内卡片高度（约 52vh）
     * immersive：铺满父级 flex 容器（用于全屏图库弹层等）
     */
    variant?: 'default' | 'immersive'
  }>(),
  { photos: undefined, variant: 'default' },
)

/** 未传入 props 时的占位图（可改成你的默认图） */
const DEFAULT_PHOTOS = [
  'https://picsum.photos/id/1015/800/600',
  'https://picsum.photos/id/1018/800/600',
  'https://picsum.photos/id/1039/800/600',
]

const photoUrls = computed(() => {
  const list = props.photos?.length ? props.photos : DEFAULT_PHOTOS
  return list.slice(0, 30)
})

const containerRef = ref<HTMLElement | null>(null)
const modalOpen = ref(false)
const modalSrc = ref('')
const modalVisible = ref(false)

let renderer: THREE.WebGLRenderer | null = null
let scene: THREE.Scene | null = null
let camera: THREE.PerspectiveCamera | null = null
let controls: OrbitControls | null = null
let treeGroup: THREE.Group | null = null
let animationId = 0
let resizeObserver: ResizeObserver | null = null

/** 每张照片的运行时数据：网格引用 + 轨道参数 */
interface PhotoRuntime {
  mesh: THREE.Mesh
  radius: number
  angle: number
  /** 相对 PHOTO_ORBIT_BASE_SPEED 的倍率，制造「不同轨道略有差异」 */
  speedMul: number
  y: number
}

let photoRuntimes: PhotoRuntime[] = []
const clickableMeshes: THREE.Object3D[] = []

const clock = new THREE.Clock()
const raycaster = new THREE.Raycaster()
const pointerNdc = new THREE.Vector2()

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rr = Math.min(r, w / 2, h / 2)
  ctx.moveTo(x + rr, y)
  ctx.arcTo(x + w, y, x + w, y + h, rr)
  ctx.arcTo(x + w, y + h, x, y + h, rr)
  ctx.arcTo(x, y + h, x, y, rr)
  ctx.arcTo(x, y, x + w, y, rr)
  ctx.closePath()
}

/**
 * 将图片绘制为带白边、圆角、阴影感的 Canvas 纹理（一次性生成，后面只更新 mesh 的 map）
 */
function buildRoundedPhotoCanvasTexture(
  img: HTMLImageElement,
  cornerRatio: number,
  borderPx: number,
  maxTexSize: number,
): THREE.CanvasTexture {
  const iw = img.naturalWidth || img.width
  const ih = img.naturalHeight || img.height
  const aspect = iw / ih

  let cw = Math.round(maxTexSize)
  let ch = Math.round(maxTexSize / aspect)
  if (ch > maxTexSize) {
    ch = maxTexSize
    cw = Math.round(maxTexSize * aspect)
  }
  cw = Math.max(64, cw)
  ch = Math.max(64, ch)

  const canvas = document.createElement('canvas')
  canvas.width = cw
  canvas.height = ch
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('2d context')

  const short = Math.min(cw, ch)
  const radius = short * cornerRatio

  ctx.clearRect(0, 0, cw, ch)
  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,0.45)'
  ctx.shadowBlur = short * 0.06
  ctx.shadowOffsetY = short * 0.012
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  roundRectPath(ctx, 0, 0, cw, ch, radius)
  ctx.fill()
  ctx.restore()

  const innerPad = borderPx
  ctx.save()
  ctx.beginPath()
  roundRectPath(ctx, innerPad, innerPad, cw - innerPad * 2, ch - innerPad * 2, radius * 0.85)
  ctx.clip()
  ctx.drawImage(img, innerPad, innerPad, cw - innerPad * 2, ch - innerPad * 2)
  ctx.restore()

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(`图片加载失败: ${url}`))
    img.src = url
  })
}

/** 低多边形树：深色圆柱树干 + 多层绿色锥体树冠 */
function createLowPolyTree(): THREE.Group {
  const g = new THREE.Group()

  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.2, 1.15, 6, 1)
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x3a2618,
    roughness: 0.85,
    metalness: 0.05,
    flatShading: true,
  })
  const trunk = new THREE.Mesh(trunkGeo, trunkMat)
  trunk.position.y = 0.58
  trunk.castShadow = false
  g.add(trunk)

  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x2f7d46,
    roughness: 0.78,
    metalness: 0.02,
    flatShading: true,
  })

  const layers = [
    { scale: 1, y: 1.45, rx: 0.95, ry: 1.35, segs: 7 },
    { scale: 0.72, y: 2.05, rx: 0.78, ry: 1.15, segs: 6 },
    { scale: 0.48, y: 2.52, rx: 0.58, ry: 0.85, segs: 5 },
  ]
  for (const L of layers) {
    const geo = new THREE.ConeGeometry(L.rx, L.ry, L.segs, 1)
    const m = new THREE.Mesh(geo, leafMat)
    m.scale.setScalar(L.scale)
    m.position.y = L.y
    m.rotation.y = Math.random() * Math.PI * 2
    g.add(m)
  }

  return g
}

function disposeObject(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh
    if (mesh.isMesh) {
      mesh.geometry?.dispose()
      const mats = mesh.material
      if (Array.isArray(mats)) mats.forEach((m) => m.dispose?.())
      else mesh.material?.dispose?.()
    }
  })
}

async function buildPhotos(sceneRoot: THREE.Group, urls: string[]) {
  clickableMeshes.length = 0
  photoRuntimes = []

  const n = urls.length
  if (n === 0) return

  for (let i = 0; i < n; i++) {
    const url = urls[i]!
    let tex: THREE.CanvasTexture
    try {
      const img = await loadImage(url)
      tex = buildRoundedPhotoCanvasTexture(img, PHOTO_CORNER_RATIO, PHOTO_BORDER_PX, PHOTO_TEX_MAX_SIZE)
    } catch {
      continue
    }

    const aspect = tex.image.width / tex.image.height
    const w = PHOTO_WORLD_WIDTH
    const h = w / aspect

    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: true,
    })
    // 每张图独立几何体，卸载时 dispose 不会误伤其他 mesh
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat)
    mesh.userData.photoSrc = url

    // --- 轨道分层：半径在 [ORBIT_RADIUS_MIN, ORBIT_RADIUS_MAX] 内按序号铺开，并加一点伪随机避免整齐 ---
    const t = n > 1 ? i / (n - 1) : 0.5
    const layerWave = Math.sin(i * 1.7) * 0.08
    const radius = THREE.MathUtils.lerp(ORBIT_RADIUS_MIN, ORBIT_RADIUS_MAX, t) + layerWave

    // --- 角速度倍率：不同轨道「略有差异」，整体仍围绕 PHOTO_ORBIT_BASE_SPEED ---
    const speedMul = 0.88 + ((i * 3) % 7) * 0.035

    const angle = (i / n) * Math.PI * 2 + i * 0.31
    const y = 0.35 + Math.sin(i * 1.1) * 0.28

    mesh.scale.set(w, h, 1)
    mesh.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius)

    sceneRoot.add(mesh)
    clickableMeshes.push(mesh)
    photoRuntimes.push({ mesh, radius, angle, speedMul, y })
  }
}

function onCanvasClick(ev: MouseEvent) {
  if (!camera || !renderer) return
  const rect = renderer.domElement.getBoundingClientRect()
  pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1
  pointerNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1
  raycaster.setFromCamera(pointerNdc, camera)
  const hits = raycaster.intersectObjects(clickableMeshes, false)
  if (!hits.length) return
  const src = hits[0]!.object.userData.photoSrc as string | undefined
  if (src) openModal(src)
}

function openModal(src: string) {
  modalSrc.value = src
  modalOpen.value = true
  requestAnimationFrame(() => {
    modalVisible.value = true
  })
}

function closeModal() {
  modalVisible.value = false
  window.setTimeout(() => {
    if (!modalVisible.value) modalOpen.value = false
  }, 280)
}

/** 捕获阶段处理 Esc：父级（如图库）也在监听 Esc 时，优先关闭照片预览而非整层弹窗 */
function onGlobalKeydown(ev: KeyboardEvent) {
  if (ev.key === 'Escape' && modalOpen.value) {
    ev.preventDefault()
    ev.stopPropagation()
    closeModal()
  }
}

async function initScene() {
  const el = containerRef.value
  if (!el) return

  const w = el.clientWidth || 1
  const h = el.clientHeight || 1

  scene = new THREE.Scene()
  scene.fog = new THREE.FogExp2(0x07060c, 0.045)

  camera = new THREE.PerspectiveCamera(48, w / h, 0.1, 50)
  camera.position.set(0, 1.1, 4.2)

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setSize(w, h)
  renderer.setClearColor(0x040308, 0.42)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  el.appendChild(renderer.domElement)

  controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.06
  controls.minDistance = 2.2
  controls.maxDistance = 8
  controls.maxPolarAngle = Math.PI * 0.52
  controls.target.set(0, 1.05, 0)

  /** 触摸屏：单指旋转会抢占纵向滚动；关闭单指轨道操作，保留双指缩放，页面可正常滑动 */
  const coarsePointer =
    typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
  if (coarsePointer) {
    controls.enableRotate = false
    controls.enablePan = false
  }

  const amb = new THREE.AmbientLight(0xddeeff, 0.35)
  scene.add(amb)
  const dir = new THREE.DirectionalLight(0xffffff, 1.05)
  dir.position.set(3, 6, 4)
  scene.add(dir)
  const rim = new THREE.DirectionalLight(0x88aaff, 0.35)
  rim.position.set(-4, 2, -3)
  scene.add(rim)

  treeGroup = createLowPolyTree()
  scene.add(treeGroup)

  const photosRoot = new THREE.Group()
  scene.add(photosRoot)

  await buildPhotos(photosRoot, photoUrls.value)

  renderer.domElement.style.cursor = 'pointer'
  renderer.domElement.addEventListener('click', onCanvasClick)

  const motionMul =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 0
      : 1

  const tick = () => {
    animationId = requestAnimationFrame(tick)
    const dt = clock.getDelta()
    if (treeGroup) treeGroup.rotation.y += TREE_ROT_SPEED * dt * motionMul

    if (camera) {
      for (const pr of photoRuntimes) {
        pr.angle += PHOTO_ORBIT_BASE_SPEED * pr.speedMul * dt * motionMul
        pr.mesh.position.x = Math.cos(pr.angle) * pr.radius
        pr.mesh.position.z = Math.sin(pr.angle) * pr.radius
        pr.mesh.position.y = pr.y
        // 始终朝向相机，避免公转时照片「侧翻」
        pr.mesh.lookAt(camera.position)
      }
    }

    controls?.update()
    if (renderer && scene && camera) renderer.render(scene, camera)
  }
  tick()
}

function teardownScene() {
  cancelAnimationFrame(animationId)
  window.removeEventListener('keydown', onGlobalKeydown)
  if (renderer) {
    renderer.domElement.removeEventListener('click', onCanvasClick)
    renderer.dispose()
    renderer.domElement.remove()
  }
  if (scene) disposeObject(scene)
  controls?.dispose()
  renderer = null
  scene = null
  camera = null
  controls = null
  treeGroup = null
  clickableMeshes.length = 0
  photoRuntimes = []
}

function onResize() {
  const el = containerRef.value
  if (!el || !camera || !renderer) return
  const w = el.clientWidth
  const h = el.clientHeight
  camera.aspect = w / h
  camera.updateProjectionMatrix()
  renderer.setSize(w, h)
}

watch(
  () => props.photos,
  async () => {
    if (!containerRef.value) return
    teardownScene()
    await nextTick()
    await initScene()
  },
  { deep: true },
)

onMounted(async () => {
  window.addEventListener('keydown', onGlobalKeydown, true)
  await nextTick()
  await initScene()
  resizeObserver = new ResizeObserver(() => onResize())
  if (containerRef.value) resizeObserver.observe(containerRef.value)
})

onUnmounted(() => {
  window.removeEventListener('keydown', onGlobalKeydown, true)
  resizeObserver?.disconnect()
  resizeObserver = null
  teardownScene()
})
</script>

<template>
  <div class="photo-tree-wrap" :class="{ 'photo-tree-wrap--immersive': variant === 'immersive' }">
    <div ref="containerRef" class="photo-tree-canvas-host" aria-label="3D 照片树场景" />
    <Teleport to="body">
      <Transition name="photo-modal">
        <div
          v-if="modalOpen"
          class="photo-modal-backdrop"
          :class="{ 'is-visible': modalVisible }"
          role="dialog"
          aria-modal="true"
          @click="closeModal"
        >
          <img
            class="photo-modal-img"
            :src="modalSrc"
            alt="放大预览"
            @click.stop
          />
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.photo-tree-wrap {
  position: relative;
  width: 100%;
  max-width: 100%;
  min-width: 0;
  min-height: min(52vh, 520px);
  border-radius: 16px;
  overflow: hidden;
  background: linear-gradient(
    160deg,
    rgba(8, 6, 14, 0.72) 0%,
    rgba(4, 3, 10, 0.55) 50%,
    rgba(6, 8, 18, 0.68) 100%
  );
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.06);
}

.photo-tree-canvas-host {
  width: 100%;
  height: min(52vh, 520px);
  min-height: 280px;
  touch-action: none;
}

@media (pointer: coarse) {
  .photo-tree-canvas-host {
    /* 单指轨道已关闭时，允许纵向滚动穿透到 Lenis/页面 */
    touch-action: pan-y pinch-zoom;
  }
}

/* 嵌入全屏弹层：随父级 flex 伸展画布区域 */
.photo-tree-wrap--immersive {
  min-height: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  border-radius: 14px;
}

.photo-tree-wrap--immersive .photo-tree-canvas-host {
  flex: 1;
  height: auto;
  min-height: min(48vh, 520px);
}

.photo-tree-canvas-host :deep(canvas) {
  display: block;
  width: 100% !important;
  height: 100% !important;
}

/* 模态：点击任意处关闭；缩放 + 淡入淡出 */
.photo-modal-backdrop {
  position: fixed;
  inset: 0;
  /* 高于朋友页图库弹层（z-index ~200000），避免大图预览被挡住 */
  z-index: 310000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  box-sizing: border-box;
  background: rgba(0, 0, 0, 0.72);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  opacity: 0;
  transition: opacity 0.28s ease;
}

.photo-modal-backdrop.is-visible {
  opacity: 1;
}

.photo-modal-img {
  max-width: min(96vw, 1400px);
  max-height: 92vh;
  width: auto;
  height: auto;
  object-fit: contain;
  border-radius: 12px;
  box-shadow: 0 24px 80px rgba(0, 0, 0, 0.55);
  transform: scale(0.92);
  opacity: 0;
  transition:
    transform 0.32s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.28s ease;
}

.photo-modal-backdrop.is-visible .photo-modal-img {
  transform: scale(1);
  opacity: 1;
}

.photo-modal-enter-active,
.photo-modal-leave-active {
  transition: opacity 0.25s ease;
}

.photo-modal-enter-from,
.photo-modal-leave-to {
  opacity: 0;
}
</style>
