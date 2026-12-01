export function normalizeName(value: string): string {
  if (!value) return ''
  return value
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

export function titleCase(value: string): string {
  const lower = value.toLocaleLowerCase('vi-VN').trim()
  return lower.charAt(0).toLocaleUpperCase('vi-VN') + lower.slice(1)
}

export function includesNormalized(haystack: string, needle: string): boolean {
  return normalizeName(haystack).includes(normalizeName(needle))
}

/** Bỏ dấu nhưng giữ nguyên chữ hoa/thường. */
export function stripDiacritics(value: string): string {
  return value
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

export function hasDiacritics(value: string): boolean {
  return value !== stripDiacritics(value)
}

export function sameFood(left: string, right: string): boolean {
  const rawA = left.toLocaleLowerCase('vi-VN').trim().replace(/\s+/g, ' ')
  const rawB = right.toLocaleLowerCase('vi-VN').trim().replace(/\s+/g, ' ')
  if (!rawA || !rawB) return false
  if (rawA === rawB) return true

  const rawPrefix = rawA.startsWith(`${rawB} `) || rawB.startsWith(`${rawA} `)
  if (rawPrefix) return true

  const a = normalizeName(left)
  const b = normalizeName(right)
  if (a === b) return true
  if (hasDiacritics(left) || hasDiacritics(right)) return false
  return a.startsWith(`${b} `) || b.startsWith(`${a} `)
}
