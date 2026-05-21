/** public 目录资源 URL（兼容 Gitee Pages 子路径 /hercrz/） */
export function publicUrl(path: string): string {
  const normalized = path.startsWith('/') ? path.slice(1) : path
  return `${import.meta.env.BASE_URL}${normalized}`
}
