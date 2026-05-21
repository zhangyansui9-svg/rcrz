/** 「足迹与故事」静态种子数据：可按需替换为你的真实行程与愿望 */

export interface VisitedPlace {
  id: string
  photo: string
  placeName: string
  dateLabel: string
  reflection: string
}

export interface WishPlace {
  id: string
  placeName: string
  eta: string
}

export const VISITED_PLACES_SEED: VisitedPlace[] = [
  {
    id: 'v1',
    photo: 'https://picsum.photos/id/1015/640/400',
    placeName: '青岛的夏',
    dateLabel: '',
    reflection: '海风、啤酒与栈桥的光，像把暑气也泡软了。',
  },
]

export const WISHLIST_SEED: WishPlace[] = [
  { id: 'w1', placeName: '绍兴', eta: '待定' },
  { id: 'w2', placeName: '无锡', eta: '待定' },
  { id: 'w3', placeName: '苏州', eta: '待定' },
  { id: 'w4', placeName: '洛阳', eta: '待定' },
  { id: 'w5', placeName: '沈阳', eta: '待定' },
  { id: 'w6', placeName: '威海', eta: '待定' },
  { id: 'w7', placeName: '西安', eta: '待定' },
  { id: 'w8', placeName: '川西', eta: '待定' },
  { id: 'w9', placeName: '喀什', eta: '待定' },
  { id: 'w10', placeName: '杭州', eta: '待定' },
  { id: 'w11', placeName: '深圳', eta: '待定' },
  { id: 'w12', placeName: '广州', eta: '待定' },
  { id: 'w13', placeName: '武汉', eta: '待定' },
  { id: 'w14', placeName: '长沙', eta: '待定' },
  { id: 'w15', placeName: '黑龙江', eta: '待定' },
  { id: 'w16', placeName: '内蒙古', eta: '待定' },
  { id: 'w17', placeName: '大理', eta: '待定' },
]

export const STORAGE_GUEST = 'yanchu-friend-guest-stories'
export const STORAGE_WISHLIST_DONE = 'yanchu-wishlist-done'

/** 朋友对「想去看看的地方」每条目的态度：想去 / 好评 / 不推荐 */
export type WishFriendReaction = 'want' | 'praise' | 'dislike'
export const STORAGE_WISHLIST_REACTIONS = 'yanchu-wishlist-friend-reactions'
