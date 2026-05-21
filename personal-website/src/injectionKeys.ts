import type { InjectionKey, Ref, ShallowRef } from 'vue'
import type Lenis from 'lenis'
import type { VisitorSession } from './visitorStorage'

export const lenisKey: InjectionKey<ShallowRef<Lenis | null>> = Symbol('lenis')

/** 程序化跳转区块（瞬间定位，无滚动动画） */
export const sectionJumpKey: InjectionKey<(href: string) => void> = Symbol('sectionJump')

/** 访客身份（HR / 朋友）与重新打开来访页 */
export const visitorContextKey: InjectionKey<{
  session: Ref<VisitorSession | null>
  showVisitorGate: Ref<boolean>
  completeVisitor: (s: VisitorSession) => void
  reopenVisitorGate: () => void
}> = Symbol('visitorContext')

/** 朋友页「足迹与故事」全屏模态开关（由 App 持有，避免 Teleport 嵌套问题） */
export const footprintsModalOpenKey: InjectionKey<Ref<boolean>> = Symbol('footprintsModalOpen')
