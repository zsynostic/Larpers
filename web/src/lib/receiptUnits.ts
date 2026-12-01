import { normalizeName } from './normalize'

/** Đơn vị đóng gói xuất hiện ngay trong tên hàng trên hoá đơn. */
const PACK_UNITS: Array<[RegExp, string]> = [
  [/\bgoi\b/, 'gói'],
  [/\bloc\b/, 'lốc'],
  [/\bhop\b/, 'hộp'],
  [/\blon\b/, 'lon'],
  [/\bchai\b/, 'chai'],
  [/\bbich\b/, 'bịch'],
  [/\btui\b/, 'túi'],
  [/\bcuon\b/, 'cuộn'],
  [/\bbo\b/, 'bó'],
  [/\bvỉ\b|\bvi\b/, 'vỉ'],
  [/\bkhay\b/, 'khay'],
  [/\bhu\b/, 'hũ'],
  [/\bcai\b/, 'cái'],
  [/\bqua\b/, 'quả'],
  [/\btrai\b/, 'trái'],
  [/\bcu\b/, 'củ'],
  [/\bnhanh\b/, 'nhánh'],
  [/\btep\b/, 'tép'],
  [/\bcay\b/, 'cây'],
]

/** Khối lượng in trong tên: 500GAM, 450G, 1KG, 500ML. */
const WEIGHT_IN_NAME = /\b\d+(?:[.,]\d+)?\s*(kg|gam|gram|gr|g|ml|l|lit|lít)\b/i

/** Từ nối vô nghĩa hay bị cắt cụt ở cuối tên. */
const FILLER_TAIL = new Set([
  'khong',
  'co',
  'loai',
  'hieu',
  'va',
  'voi',
  'cua',
  'cho',
  'hoac',
  'nhu',
  'tai',
  'dac',
  'biet',
  'cao',
  'cap',
  'nhap',
  'khau',
  'xuat',
  'xu',
  'hieu',
  'san',
  'pham',
])

/** Từ ngắn nhưng là tên món thật, không được cắt. */
const KEEP_SHORT = new Set(['ga', 'bo', 'ca', 'he', 'sa', 'toi', 'om', 'uop', 'nho', 'me', 'bi', 'mo', 'la', 'oc'])

/** Từ chỉ đơn vị đứng cuối tên ("MUỐI ĂN VISACO GÓI") không phải tên món. */
const UNIT_WORD_TAIL = new Set([
  'goi',
  'loc',
  'hop',
  'lon',
  'chai',
  'bich',
  'tui',
  'cuon',
  'bo',
  'vi',
  'khay',
  'hu',
  'cai',
  'qua',
  'trai',
  'cu',
  'nhanh',
  'tep',
  'cay',
])

/** Mặt hàng không phải thực phẩm, không nên đưa vào tủ. */
const NON_FOOD = [
  'giay ve sinh',
  'giay an',
  'khan giay',
  'khan uot',
  'nuoc rua chen',
  'nuoc lau nha',
  'nuoc xa',
  'xa bong',
  'xa phong',
  'dau goi',
  'sua tam',
  'kem danh rang',
  'ban chai',
  'bot giat',
  'nuoc xit',
  'tui rac',
  'binh xit',
  'pin ',
  'bao cao su',
  'bang ve sinh',
  'ta em be',
  'ta nguoi lon',
  'sua rua mat',
  'ao may',
  'bao tay',
  'hop dung',
]

export function isNonFood(name: string): boolean {
  const key = normalizeName(name)
  return NON_FOOD.some((word) => key === word.trim() || key.startsWith(word))
}

function packUnitFromName(name: string): string | null {
  const key = normalizeName(name)
  for (const [pattern, unit] of PACK_UNITS) {
    if (pattern.test(key)) return unit
  }
  return null
}

/**
 * Veryfi trả số lượng nhưng thường không trả đơn vị.
 * - Có đơn vị trong tên ("gói", "lon", "lốc") thì dùng.
 * - Số lẻ (0,332 / 0,922) là cân nặng, đơn vị kg.
 * - Còn lại là món đếm được.
 */
/** Đơn vị tự nhiên của từng loại hàng khi hoá đơn không ghi. */
const ITEM_UNITS: Array<[RegExp, string]> = [
  [/\btrung\b/, 'quả'],
  [/\bchuoi\b/, 'quả'],
  [/\bcam\b|\btao\b|\bxoai\b|\bchanh\b|\bdua hau\b|\bdua leo\b|\bca chua\b/, 'quả'],
  [/\bhanh la\b|\bngo ri\b|\brau thom\b/, 'nhánh'],
  [/\bsa\b/, 'cây'],
  [/\btoi\b/, 'tép'],
  [/\bgao\b/, 'kg'],
]

export function inferReceiptUnit(name: string, qty: number): string {
  const key = normalizeName(name)

  // Số lẻ nhỏ là cân nặng, kể cả khi tên có từ chỉ món đếm được ("CAM VÀNG 1,898").
  if (Number.isFinite(qty) && qty > 0 && qty < 10 && !Number.isInteger(qty)) return 'kg'

  const fromName = packUnitFromName(name)
  if (fromName) return fromName

  const weight = key.match(WEIGHT_IN_NAME)
  if (weight) {
    const unit = weight[1]
    if (unit === 'kg') return 'kg'
    if (unit === 'ml' || unit === 'l' || unit === 'lit' || unit === 'lít') return 'l'
    return 'gói'
  }

  for (const [pattern, unit] of ITEM_UNITS) {
    if (pattern.test(key)) return unit
  }

  return 'cái'
}

/** Bỏ dấu câu và từ nối bị cắt cụt ở cuối tên. */
export function trimNameTail(name: string): string {
  let tokens = name
    .replace(/[\s\-–—.,;:/|]+$/g, '')
    .replace(/^[\s\-–—.,;:/|]+/g, '')
    .split(/\s+/)
    .filter(Boolean)

  while (tokens.length > 1) {
    const last = tokens[tokens.length - 1]
    const key = normalizeName(last)
    // "KHỔ QUA" là tên món, không phải "khổ" + đơn vị "quả".
    const unitTail = UNIT_WORD_TAIL.has(key) && tokens.length > 2
    const isFiller = FILLER_TAIL.has(key) || unitTail
    // Mảnh nhãn 1-2 ký tự ở cuối ("BÍ ĐỎ HO LO") không phải tên món.
    const isFragment = key.length <= 2 && tokens.length > 2 && !KEEP_SHORT.has(key)
    // Chỉ coi là nhãn viết tắt khi có dấu chấm ("C.P") hoặc chữ số.
    // Hoá đơn in toàn chữ hoa nên không thể dựa vào chữ hoa để đoán.
    const isAcronym = /\.[A-ZÀ-Ỹ]/.test(last) || /^[A-ZÀ-Ỹ]{1,4}\d+$/.test(last)
    if (!isFiller && !isAcronym && !isFragment) break
    tokens = tokens.slice(0, -1)
  }

  return tokens.join(' ').replace(/[\s\-–—.,;:/|]+$/g, '')
}

/** "MUỐI HẠT BẠC LIÊU 500GAM" -> "500 g" để hiện trong ghi chú. */
export function packSizeFromName(name: string): string | null {
  const match = name.match(WEIGHT_IN_NAME)
  if (!match) return null
  return `${match[1].toUpperCase()}`
}
