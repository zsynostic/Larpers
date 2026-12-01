import type { Compartment, FoodCategory } from '../types'
import { normalizeName } from '../lib/normalize'

interface FoodRule {
  category: FoodCategory
  days: number
  compartment: Compartment
  unit: string
  keywords: string[]
}

const RULES: FoodRule[] = [
  { category: 'sua', days: 7, compartment: 'cooler', unit: 'hộp', keywords: ['sua chua'] },
  { category: 'sua', days: 7, compartment: 'cooler', unit: 'lon', keywords: ['sua dac'] },
  { category: 'sua', days: 7, compartment: 'cooler', unit: 'chai', keywords: ['sua tuoi', 'sua hat', 'sua bo', 'sua'] },
  { category: 'dau_phu', days: 3, compartment: 'cooler', unit: 'bìa', keywords: ['dau phu', 'tofu', 'tau hu'] },
  { category: 'com', days: 3, compartment: 'cooler', unit: 'cái', keywords: ['banh gio', 'banh bao', 'banh cuon', 'gio lua', 'cha lua', 'cha que', 'xoi', 'banh chung'] },
  { category: 'thit', days: 2, compartment: 'cooler', unit: 'g', keywords: ['thit ba chi', 'ba roi', 'thit heo', 'thit bo', 'thit ga', 'thit xay', 'thit'] },
  { category: 'hai_san', days: 2, compartment: 'cooler', unit: 'g', keywords: ['tom the', 'tom su', 'tom', 'ca thu', 'ca loc', 'ca hoi', 'ca basa', 'ca', 'muc', 'cua', 'ngheu'] },
  { category: 'trung', days: 14, compartment: 'cooler', unit: 'quả', keywords: ['trung ga', 'trung vit', 'trung cut', 'trung'] },
  { category: 'rau', days: 3, compartment: 'cooler', unit: 'g', keywords: ['rau cai', 'cai xanh', 'rau muong', 'mong toi', 'xa lach', 'rau thom', 'ngo ri', 'hanh la', 'gia do', 'rau'] },
  { category: 'cu', days: 14, compartment: 'pantry', unit: 'củ', keywords: ['hanh tay', 'hanh tim', 'ca rot', 'khoai tay', 'toi', 'gung', 'cu'] },
  { category: 'trai_cay', days: 5, compartment: 'cooler', unit: 'quả', keywords: ['tao', 'cam', 'xoai', 'chuoi', 'chanh', 'dua hau', 'dua', 'trai cay'] },
  { category: 'com', days: 2, compartment: 'cooler', unit: 'chén', keywords: ['com nguoi', 'com', 'thuc an thua', 'mon an nau chin'] },
  { category: 'do_kho', days: 180, compartment: 'pantry', unit: 'gói', keywords: ['mi goi', 'bun kho', 'hu tieu kho', 'bot', 'gao', 'do kho'] },
  { category: 'gia_vi', days: 365, compartment: 'pantry', unit: 'hũ', keywords: ['nuoc mam', 'dau an', 'nuoc tuong', 'tuong ca', 'hat nem', 'muoi', 'duong', 'tieu', 'gia vi'] },
  { category: 'do_kho', days: 180, compartment: 'pantry', unit: 'lon', keywords: ['nuoc ngot', 'nuoc tang luc', 'nuoc suoi', 'bia', 'ca phe', 'tra', 'sua hop', 'nuoc ep'] },
  { category: 'do_kho', days: 120, compartment: 'freezer', unit: 'gói', keywords: ['xuc xich', 'cha', 'gio', 'lap xuong', 'thit nguoi', 'dau ha lan'] },
  { category: 'rau', days: 7, compartment: 'cooler', unit: 'quả', keywords: ['ca chua', 'bi do', 'bi xanh', 'bau', 'dua leo', 'ot', 'bap cai', 'sup lo', 'nam', 'kho qua', 'dau bap', 'rau om', 'ngo gai'] },
  { category: 'rau', days: 30, compartment: 'freezer', unit: 'trái', keywords: ['bap ngot', 'bap', 'dau ha lan', 'do dong lanh', 'dong lanh'] },
]

export interface InferredFood {
  category: FoodCategory
  days: number
  compartment: Compartment
  unit: string
}

/** Từ khoá chỉ cần xuất hiện trong tên, dùng cho nhãn hàng. */
const CONTAINS_RULES: Array<{ words: string[]; category: FoodCategory }> = [
  { words: ['bia', 'ruou', 'nuoc ngot', 'nuoc tang luc', 'nuoc suoi', 'ca phe', 'vang sua'], category: 'do_kho' },
  { words: ['xa lach', 'rau om', 'ngo gai', 'hanh la', 'ca rot', 'bi do', 'bi xanh', 'bau'], category: 'rau' },
  { words: ['thit', 'ba roi', 'suon', 'xuong', 'ga ', 'bo '], category: 'thit' },
  { words: ['tom', 'ca thu', 'ca loc', 'ca hoi', 'muc', 'cua'], category: 'hai_san' },
]

export function inferFood(name: string): InferredFood {
  const key = normalizeName(name)
  for (const rule of RULES) {
    // Chỉ khớp ở đầu tên. Nếu khớp giữa tên thì "nước mắm cá cơm" bị nhận thành cá.
    if (rule.keywords.some((word) => key === word || key.startsWith(`${word} `))) {
      return { category: rule.category, days: rule.days, compartment: rule.compartment, unit: rule.unit }
    }
  }

  // Nhãn hàng đứng trước tên món ("SAPPORO Bia lon"): chỉ cần chứa từ khoá.
  for (const rule of CONTAINS_RULES) {
    if (rule.words.some((word) => key.includes(word))) {
      const base = RULES.find((item) => item.category === rule.category)
      if (base) {
        return { category: base.category, days: base.days, compartment: base.compartment, unit: base.unit }
      }
    }
  }

  return { category: 'khac', days: 5, compartment: 'cooler', unit: 'phần' }
}

export function categoryLabel(category: FoodCategory): string {
  const labels: Record<FoodCategory, string> = {
    rau: 'Rau củ',
    cu: 'Củ, gia vị',
    trung: 'Trứng',
    sua: 'Sữa',
    thit: 'Thịt',
    hai_san: 'Hải sản',
    dau_phu: 'Đậu phụ',
    com: 'Cơm, món chín',
    gia_vi: 'Gia vị',
    do_kho: 'Đồ khô',
    trai_cay: 'Trái cây',
    khac: 'Khác',
  }
  return labels[category]
}

/**
 * Tên chuẩn cho món quen. Dùng để sửa lỗi gõ, bỏ từ đệm từ giọng nói
 * ("sữa bò ư" -> "Sữa bò") và để chọn icon ổn định.
 */
const CANONICAL: Array<{ key: string; name: string; category: FoodCategory; unit?: string }> = [
  { key: 'sua bo', name: 'Sữa bò', category: 'sua', unit: 'hộp' },
  { key: 'sua tuoi', name: 'Sữa tươi', category: 'sua', unit: 'chai' },
  { key: 'sua chua', name: 'Sữa chua', category: 'sua', unit: 'hộp' },
  { key: 'sua dac', name: 'Sữa đặc', category: 'sua', unit: 'lon' },
  { key: 'dau phu', name: 'Đậu phụ', category: 'dau_phu', unit: 'bìa' },
  { key: 'thit ba chi', name: 'Thịt ba chỉ', category: 'thit', unit: 'g' },
  { key: 'thit heo', name: 'Thịt heo', category: 'thit', unit: 'g' },
  { key: 'thit bo', name: 'Thịt bò', category: 'thit', unit: 'g' },
  { key: 'thit ga', name: 'Thịt gà', category: 'thit', unit: 'g' },
  { key: 'trung ga', name: 'Trứng gà', category: 'trung', unit: 'quả' },
  { key: 'trung vit', name: 'Trứng vịt', category: 'trung', unit: 'quả' },
  { key: 'hanh la', name: 'Hành lá', category: 'rau', unit: 'nhánh' },
  { key: 'hanh tay', name: 'Hành tây', category: 'cu', unit: 'củ' },
  { key: 'hanh tim', name: 'Hành tím', category: 'cu', unit: 'củ' },
  { key: 'ca chua', name: 'Cà chua', category: 'rau', unit: 'quả' },
  { key: 'ca rot', name: 'Cà rốt', category: 'cu', unit: 'củ' },
  { key: 'ca thu', name: 'Cá thu', category: 'hai_san', unit: 'g' },
  { key: 'ca loc', name: 'Cá lóc', category: 'hai_san', unit: 'g' },
  { key: 'ca hoi', name: 'Cá hồi', category: 'hai_san', unit: 'g' },
  { key: 'tom su', name: 'Tôm sú', category: 'hai_san', unit: 'g' },
  { key: 'tom', name: 'Tôm', category: 'hai_san', unit: 'g' },
  { key: 'rau cai', name: 'Rau cải xanh', category: 'rau', unit: 'g' },
  { key: 'cai xanh', name: 'Rau cải xanh', category: 'rau', unit: 'g' },
  { key: 'com nguoi', name: 'Cơm nguội', category: 'com', unit: 'chén' },
  { key: 'bap ngot', name: 'Bắp ngọt', category: 'rau', unit: 'trái' },
  { key: 'chuoi', name: 'Chuối', category: 'trai_cay', unit: 'quả' },
  { key: 'tao', name: 'Táo', category: 'trai_cay', unit: 'quả' },
  { key: 'xoai', name: 'Xoài', category: 'trai_cay', unit: 'quả' },
  { key: 'dua hau', name: 'Dưa hấu', category: 'trai_cay', unit: 'quả' },
  { key: 'dua leo', name: 'Dưa leo', category: 'rau', unit: 'quả' },
  { key: 'bi do', name: 'Bí đỏ', category: 'rau', unit: 'quả' },
  { key: 'khoai tay', name: 'Khoai tây', category: 'cu', unit: 'củ' },
  { key: 'toi', name: 'Tỏi', category: 'cu', unit: 'tép' },
  { key: 'gung', name: 'Gừng', category: 'cu', unit: 'củ' },
  { key: 'sa', name: 'Sả', category: 'rau', unit: 'cây' },
  { key: 'ot', name: 'Ớt', category: 'rau', unit: 'quả' },
  { key: 'nam', name: 'Nấm', category: 'rau', unit: 'g' },
  { key: 'gao', name: 'Gạo', category: 'do_kho', unit: 'kg' },
  { key: 'muoi', name: 'Muối', category: 'gia_vi', unit: 'hũ' },
  { key: 'duong', name: 'Đường', category: 'gia_vi', unit: 'hũ' },
  { key: 'nuoc mam', name: 'Nước mắm', category: 'gia_vi', unit: 'chai' },
  { key: 'nuoc tuong', name: 'Nước tương', category: 'gia_vi', unit: 'chai' },
  { key: 'dau an', name: 'Dầu ăn', category: 'gia_vi', unit: 'chai' },
]

const CANONICAL_SORTED = [...CANONICAL].sort((a, b) => b.key.length - a.key.length)

export interface CanonicalFood {
  name: string
  category: FoodCategory
  unit?: string
}

/** Trả về tên chuẩn khi tên bắt đầu bằng một món đã biết. */
export function canonicalFood(name: string): CanonicalFood | null {
  const key = normalizeName(name)
  if (!key) return null
  for (const entry of CANONICAL_SORTED) {
    if (key === entry.key) return { name: entry.name, category: entry.category, unit: entry.unit }
    if (key.startsWith(`${entry.key} `)) {
      const rest = key.slice(entry.key.length + 1).trim()
      // Từ đệm từ giọng nói ("sữa bò ư", "cà chua nha") không phải tên món.
      if (rest.length > 2) continue
      return { name: entry.name, category: entry.category, unit: entry.unit }
    }
    // Lỗi gõ dính liền: "sữa bòư"
    if (key.startsWith(entry.key) && key.length - entry.key.length <= 2) {
      return { name: entry.name, category: entry.category, unit: entry.unit }
    }
  }
  return null
}

/** Món sinh khí ethylene, làm chín nhanh rau củ để gần. */
const ETHYLENE_PRODUCERS = ['chuoi', 'tao', 'ca chua', 'xoai', 'le', 'du du', 'kiwi', 'dao', 'bo', 'mang cau', 'nho']

/** Rau củ nhạy cảm với ethylene. */
const ETHYLENE_SENSITIVE = [
  'rau',
  'cai',
  'xa lach',
  'dua leo',
  'ca rot',
  'bong cai',
  'sup lo',
  'bap cai',
  'ot',
  'bi',
  'nam',
  'ngo ri',
  'hanh la',
  'gia do',
  'dau',
  'kho qua',
]

function keyMatches(key: string, words: string[]): boolean {
  return words.some((word) => key === word || key.startsWith(`${word} `) || key.includes(` ${word}`))
}

export function isEthyleneProducer(name: string): boolean {
  return keyMatches(normalizeName(name), ETHYLENE_PRODUCERS)
}

export function isEthyleneSensitive(name: string, category: FoodCategory): boolean {
  if (category === 'rau' || category === 'trai_cay') return true
  return keyMatches(normalizeName(name), ETHYLENE_SENSITIVE)
}

/** Số ngày dùng sau khi mở nắp, theo nhóm món. */
export function openedDays(category: FoodCategory): number {
  const days: Partial<Record<FoodCategory, number>> = {
    sua: 7,
    thit: 2,
    rau: 3,
    trung: 5,
    hai_san: 1.5,
    dau_phu: 2,
    com: 2,
    cu: 7,
    trai_cay: 4,
    do_kho: 180,
    gia_vi: 365,
    khac: 3,
  }
  return days[category] ?? 3
}
