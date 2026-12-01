import type { InventoryItem } from '../types'
import { effectiveDaysForInventory } from './engine'

export function formatQty(value: number): string {
  const digits = Number.isInteger(value) || Math.abs(value) >= 10 ? 1 : 2
  return new Intl.NumberFormat('vi-VN', {
    maximumFractionDigits: digits,
    minimumFractionDigits: 0,
  }).format(value)
}

/** 1.234.000đ — đúng định dạng tiền Việt để hiện trên thẻ gợi ý. */
export function formatVnd(value: number): string {
  return `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(Math.round(value))}đ`
}

export function formatDays(days: number): string {
  if (days < 0) {
    const overdue = Math.max(1, Math.ceil(-days))
    return `Quá hạn ${overdue} ngày`
  }
  const whole = Math.ceil(days)
  if (whole <= 0) return 'Hết hạn hôm nay'
  return `Còn ${whole} ngày`
}

export function isExpired(item: InventoryItem): boolean {
  return effectiveDaysForInventory(item) < 0
}

export function expiryTone(item: InventoryItem): 'expired' | 'red' | 'amber' | 'green' | 'blue' {
  const days = effectiveDaysForInventory(item)
  if (days < 0) return 'expired'
  if (days <= 1) return 'red'
  if (days <= 3) return 'amber'
  if (item.compartment === 'freezer') return 'blue'
  return 'green'
}

/**
 * Chỉ trả về ghi chú khi nó thêm thông tin người dùng chưa thấy được từ màu và số ngày.
 */
export function expiryHint(item: InventoryItem): string {
  const days = effectiveDaysForInventory(item)
  if (days < 0) return 'bỏ khỏi tủ'
  if (item.nearEthylene && days <= 3) return 'gần chuối, táo'
  return ''
}

/**
 * Khoá ngày theo lịch máy. Dùng `toISOString()` sẽ lệch một ngày ở múi giờ dương
 * (nửa đêm giờ Việt Nam là 17:00 hôm trước theo UTC), làm biểu đồ 7 ngày bỏ mất
 * số liệu của chính hôm nay.
 */
export function localDayKey(date: Date): string {
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function todayLabel(): string {
  const text = new Intl.DateTimeFormat('vi-VN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date())
  return text.charAt(0).toLocaleUpperCase('vi-VN') + text.slice(1)
}

export function dateInputValue(iso: string): string {
  const date = new Date(iso)
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function dateFromInput(value: string): string {
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year, (month ?? 1) - 1, day ?? 1)
  return date.toISOString()
}

export function relativeDate(iso: string): string {
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(iso))
}

export function fractionLabel(remaining: number, total: number): string {
  if (total <= 0) return ''
  const ratio = remaining / total
  if (ratio > 0.85) return 'còn đầy'
  if (ratio > 0.55) return 'còn hơn nửa'
  if (ratio > 0.45) return 'còn một nửa'
  if (ratio > 0.2) return 'còn một phần ba'
  return 'còn ít'
}
