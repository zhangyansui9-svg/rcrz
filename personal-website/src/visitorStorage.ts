export type VisitorRole = 'hr' | 'friend'

export interface VisitorSession {
  role: VisitorRole
  name: string
  enteredAt: number
}

const LS_KEY = 'yanchu_visitor_session_v1'
/** localStorage 不可写（隐私模式/配额等）时，同标签页内用 sessionStorage 兜底，避免一刷新就回到登录页 */
const SS_SESSION_FALLBACK = 'yanchu_visitor_session_v1_ss'

/** HR 从「关于我」跳转朋友页时写入；FriendEntry 读一次后弹出问候并清除 */
export const SS_SHOW_HR_TO_FRIEND_WELCOME = 'yanchu_show_hr_to_friend_welcome_v1'

export function loadVisitorSession(): VisitorSession | null {
  if (typeof window === 'undefined') return null
  try {
    let raw = localStorage.getItem(LS_KEY)
    if (!raw) raw = sessionStorage.getItem(SS_SESSION_FALLBACK)
    if (!raw) return null
    const o = JSON.parse(raw) as Partial<VisitorSession>
    if (o.role !== 'hr' && o.role !== 'friend') return null
    /** 旧版 guest 会话作废，需重新登记 */
    if (String(o.role) === 'guest') return null
    if (typeof o.name !== 'string' || !o.name.trim()) return null
    return {
      role: o.role,
      name: o.name.trim().slice(0, 32),
      enteredAt: typeof o.enteredAt === 'number' ? o.enteredAt : Date.now(),
    }
  } catch {
    return null
  }
}

/** @returns 是否成功写入至少一种存储（失败时仍可仅内存登录，但刷新后会再出现来访页） */
export function saveVisitorSession(s: VisitorSession): boolean {
  const payload = JSON.stringify(s)
  try {
    localStorage.setItem(LS_KEY, payload)
    try {
      sessionStorage.removeItem(SS_SESSION_FALLBACK)
    } catch {
      /* */
    }
    return true
  } catch {
    try {
      sessionStorage.setItem(SS_SESSION_FALLBACK, payload)
      return true
    } catch {
      return false
    }
  }
}

export function clearVisitorSession() {
  try {
    localStorage.removeItem(LS_KEY)
  } catch {
    /* */
  }
  try {
    sessionStorage.removeItem(SS_SESSION_FALLBACK)
  } catch {
    /* */
  }
}
