/**
 * public/photorr 下图库清单：朋友页与 HR 长页 3D 树共用。
 */
import { publicUrl } from '@/utils/publicAsset'

export interface PhotorrGalleryEntry {
  file: string
  title?: string
  caption?: string
}

export const PHOTORR_GALLERY: PhotorrGalleryEntry[] = [
  { file: '69749d0a37a824cfdcbef1e1fb046ec6.jpg', title: '湖边花花', caption: '' },
  { file: '9803284cd516f5505c908e2a6023299.jpg', title: '第二海浴场', caption: '' },
  { file: 'bc3beb6c878b1e784779b88cc209933c.jpg', title: '爱琴海的瓷花，有点贵', caption: '' },
  { file: 'c4c2dca4e50cb7e4832cef2a27eb040.jpg', title: '我忘了，小麦岛的路上', caption: '' },
  { file: 'Image_1718629634375.jpg', title: '拥有钢铁侠的男人', caption: '' },
  { file: 'IMG_0767.jpg', title: '南京大排档一般一般可以试试', caption: '' },
  { file: 'IMG_0825.jpg', title: '中山陵', caption: '' },
  { file: 'IMG_0848.jpg', title: '江边风铃，净化心灵', caption: '' },
  { file: 'IMG_0857.jpg', title: '晚霞轮渡，这个值', caption: '' },
  { file: 'IMG_0869.jpg', title: '江边晚霞，瓦达西纯爱', caption: '' },
  { file: 'IMG_0871.jpg', title: '玄武门，门口存包不要钱嘿嘿', caption: '' },
  { file: 'IMG_0976.jpg', title: '紫峰大厦，', caption: '' },
  { file: 'IMG_1200.JPG', title: '天坛祈年殿', caption: '' },
  { file: 'IMG_1384.JPG', title: '胡同花花+1', caption: '' },
  { file: 'IMG_1388.JPG', title: '胡同花花+2', caption: '' },
  { file: 'IMG_1698.JPG', title: '哇，夏雨荷哎', caption: '' },
  { file: 'IMG_1706.JPG', title: '趵突泉的鱼，好多鱼', caption: '' },
  { file: 'IMG_1710.JPG', title: '锦鲤附体你我了', caption: '' },
  { file: 'IMG_1739.JPG', title: '超然楼开灯后散场', caption: '' },
  { file: 'IMG_1744.JPG', title: '挤不到前面，就这么拍了', caption: '' },
  { file: 'IMG_1748.JPG', title: '曲水亭街美滴', caption: '' },
  { file: 'IMG_20240904_075411.jpg', title: '泰山下山路，红门见', caption: '' },
  { file: 'IMG_20250624_084947.jpg', title: '圣弥尔教堂，里面不用去', caption: '' },
  { file: 'mmexport1727600147396.jpg', title: '嘿嘿，应该是lrx拍的', caption: '' },
  { file: 'mmexport1729242141099.jpg', title: '哇哇，秋天雨后', caption: '' },
]

export function photorrUrl(filename: string): string {
  return publicUrl(`photorr/${encodeURIComponent(filename)}`)
}
