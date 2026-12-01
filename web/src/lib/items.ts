import type { InventoryItem, ParsedFood, Recipe } from '../types'
import { normalizeName } from './normalize'
import { estimateUnitPrice } from '../data/prices'
import { formatQty } from './format'
import { isEthyleneProducer, isEthyleneSensitive, openedDays } from '../data/shelfLife'
import { expiryFromDays } from '../data/seed'
import { sameFood } from './normalize'

/**
 * Chai, hộp, lon đã bấm dùng là coi như mở nắp, không cần người dùng tự đánh dấu.
 * Áp dụng cho sữa, nước uống, gia vị đóng chai.
 */
export function autoOpensOnUse(item: InventoryItem): boolean {
  if (item.opened) return false
  if (item.category === 'sua') return true
  const unit = normalizeName(item.unit)
  return ['chai', 'hop', 'lon', 'lit', 'l', 'hu', 'bich', 'can'].includes(unit)
}

/** Đơn vị đếm rời: không ai đập lẻ 2,67 quả trứng. */
const COUNT_UNITS = [
  'qua',
  'trai',
  'cu',
  'nhanh',
  'bo',
  'goi',
  'lon',
  'hop',
  'bia',
  'chen',
  'cai',
  'tep',
  'cay',
  'mieng',
  'lat',
  'tui',
  'hu',
  'loc',
  'khay',
  'vi',
  'cuon',
  'can',
  'chai',
]

export function isCountUnit(unit: string): boolean {
  return COUNT_UNITS.includes(normalizeName(unit))
}

/**
 * Gợi ý lượng dùng: đồ đếm rời chỉ có số nguyên, đồ cân đo mới chia được.
 */
export function consumePresets(qty: number, unit: string): Array<{ label: string; value: number }> {
  const round = (value: number) => Math.round(value * 100) / 100

  if (isCountUnit(unit)) {
    const values = [1, Math.floor(qty / 2), Math.ceil(qty / 2), qty]
      .filter((value, index, list) => value >= 1 && value <= qty && list.indexOf(value) === index)
      .sort((a, b) => a - b)
    return values.map((value) => ({
      label: value === qty ? 'Tất cả' : `${formatQty(value)} ${unit}`,
      value,
    }))
  }

  return [
    { label: 'Một nửa', value: round(qty / 2) },
    { label: 'Một phần ba', value: round(qty / 3) },
    { label: 'Một phần tư', value: round(qty / 4) },
    { label: 'Tất cả', value: qty },
  ].filter((preset, index, list) => {
    if (preset.value <= 0) return false
    // Bỏ nhãn trùng số lượng hiển thị (1/3 và 1/4 của 1 chai đều là 0,3).
    const shown = `${formatQty(preset.value)} ${unit}`
    return list.findIndex((x) => `${formatQty(x.value)} ${unit}` === shown) === index
  })
}

export type FoodFilter = 'all' | 'rau' | 'thit' | 'hai_san' | 'trung' | 'sua' | 'do_kho'

export const FOOD_FILTERS: Array<{ id: FoodFilter; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'rau', label: 'Rau củ' },
  { id: 'thit', label: 'Thịt' },
  { id: 'hai_san', label: 'Cá, hải sản' },
  { id: 'trung', label: 'Trứng' },
  { id: 'sua', label: 'Sữa' },
  { id: 'do_kho', label: 'Đồ khô' },
]

const FILTER_CATEGORIES: Record<Exclude<FoodFilter, 'all'>, string[]> = {
  rau: ['rau', 'cu', 'trai_cay'],
  thit: ['thit'],
  hai_san: ['hai_san'],
  trung: ['trung'],
  sua: ['sua', 'dau_phu'],
  do_kho: ['do_kho', 'gia_vi', 'com'],
}

/** Lọc nhanh trong tủ: chỉ cá, chỉ thịt, chỉ rau… */
export function matchesFoodFilter(item: { category: string }, filter: FoodFilter): boolean {
  if (filter === 'all') return true
  return FILTER_CATEGORIES[filter].includes(item.category)
}

/** Xoá một món đã hết hạn là bỏ hỏng, cần ghi vào thống kê lãng phí. */
export function deleteCountsAsWaste(expired: boolean): boolean {
  return expired
}

export function round2(value: number): number {
  return Math.round(value * 100) / 100
}

export function itemFromParsed(parsed: ParsedFood, index = 0): InventoryItem {
  return {
    id: `inv_${Date.now()}_${index}`,
    name: parsed.name,
    category: parsed.category,
    qty: parsed.qty,
    unit: parsed.unit,
    expiresAt: parsed.expiresAt,
    opened: parsed.opened,
    correctCompartment: parsed.correctCompartment,
    nearEthylene: parsed.nearEthylene,
    ethyleneRisk: parsed.nearEthylene,
    compartment: parsed.compartment,
    note: parsed.note,
    addedAt: new Date().toISOString(),
    unitPrice: estimateUnitPrice(parsed.name, parsed.category, parsed.unit),
  }
}

function earlierDate(left: string, right: string): string {
  return new Date(left).getTime() <= new Date(right).getTime() ? left : right
}

/**
 * Khí ethylene: chuối, táo, cà chua làm rau củ để gần chín nhanh.
 * Khi thêm một món sinh khí, đánh dấu các món nhạy cảm cùng ngăn.
 * Khi thêm một món nhạy cảm, đánh dấu nếu trong ngăn đã có món sinh khí.
 */
export function applyEthylene(
  inventory: InventoryItem[],
  added: InventoryItem,
): InventoryItem[] {
  const addedIsProducer = isEthyleneProducer(added.name)
  const addedIsSensitive = isEthyleneSensitive(added.name, added.category)
  if (!addedIsProducer && !addedIsSensitive) return inventory

  return inventory.map((item) => {
    if (item.id === added.id) return item
    if (item.compartment !== added.compartment) return item

    const itemIsProducer = isEthyleneProducer(item.name)
    const itemIsSensitive = isEthyleneSensitive(item.name, item.category)

    if (addedIsProducer && itemIsSensitive && !item.nearEthylene) {
      return { ...item, nearEthylene: true, ethyleneRisk: true }
    }
    if (addedIsSensitive && itemIsProducer && !item.nearEthylene) {
      return { ...item, nearEthylene: true, ethyleneRisk: true }
    }
    return item
  })
}

export function mergeInventory(
  inventory: InventoryItem[],
  incoming: InventoryItem,
): InventoryItem[] {
  const index = inventory.findIndex(
    (item) =>
      item.id !== incoming.id &&
      item.unit === incoming.unit &&
      item.compartment === incoming.compartment &&
      sameFood(item.name, incoming.name),
  )

  if (index === -1) {
    return applyEthylene([incoming, ...inventory], incoming)
  }

  const existing = inventory[index]
  const merged: InventoryItem = {
    ...existing,
    qty: round2(existing.qty + incoming.qty),
    expiresAt: earlierDate(existing.expiresAt, incoming.expiresAt),
    opened: existing.opened || incoming.opened,
    correctCompartment: existing.correctCompartment && incoming.correctCompartment,
    nearEthylene: existing.nearEthylene || incoming.nearEthylene,
    ethyleneRisk: existing.ethyleneRisk || incoming.ethyleneRisk || existing.nearEthylene || incoming.nearEthylene,
    unitPrice: existing.unitPrice ?? incoming.unitPrice,
  }

  const next = inventory.map((item, itemIndex) => (itemIndex === index ? merged : item))
  return applyEthylene(next, merged)
}

export interface Deduction {
  name: string
  qty: number
  unit: string
}

export function deductRecipe(
  inventory: InventoryItem[],
  recipe: Recipe,
): { inventory: InventoryItem[]; deductions: Deduction[] } {
  const next = inventory.map((item) => ({ ...item }))
  const deductions: Deduction[] = []

  for (const requirement of recipe.req) {
    const target = next.find((item) => item.qty > 0 && sameFood(item.name, requirement.name))
    if (!target) continue
    const amount = Math.min(target.qty, requirement.amount)
    target.qty = round2(target.qty - amount)
    deductions.push({ name: target.name, qty: amount, unit: target.unit })
  }

  return {
    inventory: next.filter((item) => item.qty > 0),
    deductions,
  }
}

/**
 * Dùng một phần: trừ số lượng và, nếu mở nắp, tính lại hạn theo ngày mở.
 * Ví dụ chai sữa 1 lít mở nắp dùng 0,5 lít: hạn đổi từ 4 ngày còn 7 ngày kể từ hôm nay,
 * nhưng không dài hơn hạn cũ.
 */
export function applyPartialUse(
  item: InventoryItem,
  amount: number,
  opened: boolean,
  now = new Date(),
): InventoryItem {
  const used = Math.min(item.qty, Math.max(0, amount))
  const remaining = round2(item.qty - used)
  const next: InventoryItem = { ...item, qty: remaining }

  if (opened && !item.opened) {
    const limit = expiryFromDays(openedDays(item.category))
    next.opened = true
    next.expiresAt = earlierDate(item.expiresAt, limit)
  }

  return next
}
