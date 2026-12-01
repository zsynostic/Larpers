import { normalizeName } from '../lib/normalize'

/**
 * Đơn giá ước lượng để tính thiệt hại khi bỏ hỏng.
 * Giá theo đơn vị cơ sở: đồng/gam, đồng/ml, hoặc đồng cho một món đếm rời.
 */
type Dimension = 'weight' | 'volume' | 'count'

const WEIGHT: Record<string, number> = {
  mg: 0.001,
  g: 1,
  gr: 1,
  gam: 1,
  gram: 1,
  kg: 1000,
  lang: 100,
  'lạng': 100,
  ky: 1000,
  ki: 1000,
  'kí': 1000,
  'ký': 1000,
}

const VOLUME: Record<string, number> = {
  ml: 1,
  l: 1000,
  lit: 1000,
  'lít': 1000,
}

function dimensionOf(unit: string): Dimension | null {
  const key = normalizeName(unit)
  if (WEIGHT[key] !== undefined) return 'weight'
  if (VOLUME[key] !== undefined) return 'volume'
  if (key) return 'count'
  return null
}

function factorToBase(unit: string): number {
  const key = normalizeName(unit)
  return WEIGHT[key] ?? VOLUME[key] ?? 1
}

/** Giá mỗi đơn vị cơ sở, theo nhóm hàng. */
const CATEGORY_BASE_PRICE: Record<string, number> = {
  thit: 150,
  hai_san: 220,
  trung: 4000,
  sua: 32,
  dau_phu: 8000,
  com: 10000,
  rau: 15,
  cu: 20,
  trai_cay: 25,
  do_kho: 40,
  gia_vi: 60,
  khac: 20,
}

/** Giá cho một món đếm rời khi nhóm hàng vốn tính theo cân. */
const CATEGORY_COUNT_PRICE: Record<string, number> = {
  thit: 50_000,
  hai_san: 60_000,
  trung: 4000,
  sua: 12_000,
  dau_phu: 8000,
  com: 10_000,
  rau: 8000,
  cu: 6000,
  trai_cay: 8000,
  do_kho: 15_000,
  gia_vi: 25_000,
  khac: 10_000,
}

/** Giá riêng cho món quen, đúng như giá ngoài chợ. */
const NAME_PRICES: Array<{ key: string; price: number; unit: string }> = [
  { key: 'hanh la', price: 5000, unit: 'bó' },
  { key: 'ca chua', price: 12_000, unit: 'kg' },
  { key: 'thit ba chi', price: 150_000, unit: 'kg' },
  { key: 'thit heo', price: 140_000, unit: 'kg' },
  { key: 'thit bo', price: 250_000, unit: 'kg' },
  { key: 'thit ga', price: 90_000, unit: 'kg' },
  { key: 'trung ga', price: 4000, unit: 'quả' },
  { key: 'trung vit', price: 4500, unit: 'quả' },
  { key: 'sua tuoi', price: 32_000, unit: 'l' },
  { key: 'dau phu', price: 8000, unit: 'bìa' },
  { key: 'com nguoi', price: 10_000, unit: 'chén' },
  { key: 'rau cai xanh', price: 15_000, unit: 'kg' },
  { key: 'ca rot', price: 20_000, unit: 'kg' },
  { key: 'hanh tay', price: 25_000, unit: 'kg' },
  { key: 'bap ngot', price: 15_000, unit: 'trái' },
  { key: 'gao', price: 25_000, unit: 'kg' },
  { key: 'muoi', price: 15_000, unit: 'hũ' },
  { key: 'nuoc mam', price: 35_000, unit: 'chai' },
  { key: 'dau an', price: 45_000, unit: 'chai' },
  { key: 'duong', price: 22_000, unit: 'kg' },
  { key: 'toi', price: 80_000, unit: 'kg' },
  { key: 'gung', price: 60_000, unit: 'kg' },
  { key: 'ot', price: 40_000, unit: 'kg' },
  { key: 'nam', price: 60_000, unit: 'kg' },
  { key: 'sa', price: 20_000, unit: 'cây' },
  { key: 'ca thu', price: 220_000, unit: 'kg' },
  { key: 'ca loc', price: 90_000, unit: 'kg' },
  { key: 'tom', price: 250_000, unit: 'kg' },
]

const NAME_PRICES_SORTED = [...NAME_PRICES].sort((a, b) => b.key.length - a.key.length)

function findNamePrice(name: string): { price: number; unit: string } | null {
  const key = normalizeName(name)
  if (!key) return null
  for (const entry of NAME_PRICES_SORTED) {
    if (key === entry.key || key.startsWith(`${entry.key} `)) {
      return { price: entry.price, unit: entry.unit }
    }
  }
  return null
}

/**
 * Đơn giá theo đúng đơn vị của món: "Thịt ba chỉ" 150.000đ/kg
 * trả về 150 khi hỏi theo gam, 150.000 khi hỏi theo kg.
 */
export function estimateUnitPrice(name: string, category: string, unit: string): number {
  const target = dimensionOf(unit) ?? 'count'
  const targetFactor = factorToBase(unit)

  const named = findNamePrice(name)
  if (named) {
    const source = dimensionOf(named.unit) ?? 'count'
    if (source === target) {
      const perBase = named.price / factorToBase(named.unit)
      return Math.round(perBase * targetFactor)
    }
  }

  const basePrice = CATEGORY_BASE_PRICE[category] ?? CATEGORY_BASE_PRICE.khac
  if (target === 'count') {
    return CATEGORY_COUNT_PRICE[category] ?? CATEGORY_COUNT_PRICE.khac
  }
  return Math.round(basePrice * targetFactor)
}

/** Tổng giá trị còn lại của một món trong tủ. */
export function inventoryValue(qty: number, unitPrice: number): number {
  return Math.max(0, qty) * Math.max(0, unitPrice)
}
