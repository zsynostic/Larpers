import type { ParsedFood } from '../types'
import { canonicalFood, inferFood } from '../data/shelfLife'
import { expiryFromDays, startOfToday } from '../data/seed'
import { hasDiacritics, normalizeName, titleCase } from './normalize'
import { restoreAccents } from './accents'
import { trimNameTail } from './receiptUnits'

const UNITS = [
  'kg',
  'gam',
  'gram',
  'gr',
  'g',
  'lạng',
  'lang',
  'kí',
  'ký',
  'ki',
  'ky',
  'cân',
  'can',
  'lít',
  'lit',
  'l',
  'ml',
  'quả',
  'qua',
  'trái',
  'trai',
  'chai',
  'hộp',
  'hop',
  'bìa',
  'bia',
  'bịch',
  'bich',
  'gói',
  'goi',
  'lốc',
  'loc',
  'cuộn',
  'cuon',
  'khay',
  'túi',
  'tui',
  'vỉ',
  'lon',
  'củ',
  'cu',
  'nhánh',
  'nhanh',
  'bó',
  'bo',
  'miếng',
  'mieng',
  'chén',
  'chen',
  'bát',
  'bat',
  'muỗng',
  'tép',
  'cây',
  'cái',
  'phần',
  'hũ',
  'con',
  'thùng',
  'yến',
]

const NUMBER_WORDS: Record<string, number> = {
  mot: 1,
  hai: 2,
  ba: 3,
  bon: 4,
  nam: 5,
  sau: 6,
  bay: 7,
  tam: 8,
  chin: 9,
  muoi: 10,
  nua: 0.5,
}

function parseNumber(value: string): number | null {
  const normalized = normalizeName(value).replace(',', '.')
  if (/^\d+(\.\d+)?$/.test(normalized)) return Number(normalized)
  return NUMBER_WORDS[normalized] ?? null
}

/** "lạng" = 100 g, "kí" = 1 kg, "yến" = 10 kg. */
const ACCENTED_UNITS: Record<string, string> = {
  qua: 'quả',
  trai: 'trái',
  hop: 'hộp',
  bia: 'bìa',
  bich: 'bịch',
  goi: 'gói',
  lon: 'lon',
  cu: 'củ',
  nhanh: 'nhánh',
  bo: 'bó',
  mieng: 'miếng',
  chen: 'chén',
  bat: 'bát',
  muong: 'muỗng',
  tep: 'tép',
  cay: 'cây',
  cai: 'cái',
  phan: 'phần',
  hu: 'hũ',
  con: 'con',
  thung: 'thùng',
  chai: 'chai',
  kg: 'kg',
  g: 'g',
  ml: 'ml',
}

export function looksLikeUnit(value: string): boolean {
  const key = normalizeName(value)
  if (!key) return false
  return Boolean(ACCENTED_UNITS[key]) || ['lang', 'ki', 'ky', 'can', 'gam', 'gram', 'gr', 'lit', 'yen'].includes(key)
}

function normalizeUnit(qty: number, unit: string): { qty: number; unit: string } {
  const key = normalizeName(unit)
  if (key === 'lang') return { qty: qty * 100, unit: 'g' }
  if (key === 'ki' || key === 'ky' || key === 'can') return { qty, unit: 'kg' }
  if (key === 'gam' || key === 'gram' || key === 'gr') return { qty, unit: 'g' }
  if (key === 'lit') return { qty, unit: 'l' }
  if (key === 'yen') return { qty: qty * 10, unit: 'kg' }
  // OCR thường bỏ dấu đơn vị: "qua", "hop", "chen".
  if (ACCENTED_UNITS[key]) return { qty, unit: ACCENTED_UNITS[key] }
  return { qty, unit }
}

function stripExpiry(text: string): { text: string; days: number | null } {
  let result = text
  let days: number | null = null

  const relative = result.match(
    /(?:hạn(?:\s*sử dụng)?|hsd|hết hạn|còn)\s*(\d+(?:[.,]\d+)?)\s*(?:ngày)?/i,
  )
  if (relative) {
    days = Number(relative[1].replace(',', '.'))
    result = result.replace(relative[0], ' ')
  } else {
    const trailing = result.match(/(\d+)\s*ngày\s*nữa/i)
    if (trailing) {
      days = Number(trailing[1])
      result = result.replace(trailing[0], ' ')
    }
  }

  const dateMatch = result.match(/(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?/)
  if (dateMatch) {
    const day = Number(dateMatch[1])
    const month = Number(dateMatch[2])
    const yearRaw = dateMatch[3]
    const year = yearRaw
      ? Number(yearRaw.length === 2 ? `20${yearRaw}` : yearRaw)
      : new Date().getFullYear()
    const date = new Date(year, month - 1, day)
    if (!Number.isNaN(date.getTime())) {
      const today = startOfToday()
      days = Math.ceil((date.getTime() - today.getTime()) / 86_400_000)
      result = result.replace(dateMatch[0], ' ')
    }
  }

  return { text: result, days }
}

function stripNoise(text: string): string {
  return text
    .replace(/^(?:thêm|mua|cho|cất|bỏ|nhập)\s+/i, '')
    .replace(/\b(?:vào|trong)\s+tủ(?:\s+lạnh)?\b/gi, ' ')
    .replace(/\bngăn\s+(?:mát|đông|rau|cấp đông)\b/gi, ' ')
    .replace(/\b(?:đã\s+mở(?:\s+nắp)?|mở\s+nắp)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function splitQuantity(text: string): { qty: number; unit: string; name: string } {
  const normalized = text.trim()
  const unitPattern = UNITS.map((unit) => unit.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')
  const match = normalized.match(
    new RegExp(
      `^(\\d+(?:[.,]\\d+)?|một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười|nửa)\\s*(${unitPattern})?\\s+(.+)$`,
      'i',
    ),
  )

  if (match) {
    const qty = parseNumber(match[1]) ?? 1
    const unit = match[2]?.toLocaleLowerCase('vi-VN') ?? ''
    const name = match[3].trim()
    return { qty, unit, name }
  }

  const trailing = normalized.match(
    new RegExp(`^(.+?)\\s+(\\d+(?:[.,]\\d+)?)\\s*(${unitPattern})$`, 'i'),
  )
  if (trailing) {
    return {
      qty: parseNumber(trailing[2]) ?? 1,
      unit: trailing[3].toLocaleLowerCase('vi-VN'),
      name: trailing[1].trim(),
    }
  }

  return { qty: 1, unit: '', name: normalized }
}

const PACK_NOTE = /\([^)]*\)|\[[^\]]*\]/g
const SIZE_TOKEN = /\b\d+(?:[.,]\d+)?\s*(?:kg|mg|ml|cl|gram|gr|gam|lít|lit|g|l)\b/gi
const PERCENT = /\b\d{1,3}\s*%/g
const TRAILING_CODE = /[\s-]+(?:cb|hh|sp|tp|kg|g|ml|l)\s*$/i
const UNIT_PATTERN = UNITS.map((unit) => unit.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')
const TRAILING_QTY = new RegExp(`[\\s-]+\\d+(?:[.,]\\d+)?\\s*(?:${UNIT_PATTERN})\\s*$`, 'i')
const MAX_NAME_TOKENS = 4

function isCapitalized(token: string): boolean {
  const first = token.charAt(0)
  return first === first.toLocaleUpperCase('vi-VN') && first !== first.toLocaleLowerCase('vi-VN')
}

/**
 * Tên trên hoá đơn thường dài và dính nhãn:
 * "Bánh giò nhân thịt thọ phát 150g (cb)" hay "Nước mắm cá cơm Nam Ngư 500ml".
 *
 * Bỏ khối trong ngoặc, khối lượng, phần trăm, mã lô; bỏ đuôi nhãn viết hoa;
 * rồi cắt về tối đa bốn từ để còn lại tên món.
 */
export function cleanFoodName(raw: string): string {
  let text = raw
    .replace(PACK_NOTE, ' ')
    .replace(SIZE_TOKEN, ' ')
    .replace(PERCENT, ' ')
    .replace(/[·|,;:/–—-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  for (let i = 0; i < 4; i += 1) {
    const next = text.replace(TRAILING_QTY, '').replace(TRAILING_CODE, '').trim()
    if (next === text) break
    text = next
  }

  let tokens = text.split(' ').filter(Boolean)
  const letters = tokens.filter((token) => /[a-zA-ZÀ-ỹ]/.test(token))
  // Hoá đơn in toàn chữ hoa thì không dùng chữ hoa để đoán nhãn.
  const allCaps =
    letters.length > 0 && letters.every((token) => token === token.toLocaleUpperCase('vi-VN'))

  if (!allCaps) {
    while (tokens.length > 2 && isCapitalized(tokens[tokens.length - 1])) {
      tokens = tokens.slice(0, -1)
    }
  }

  if (tokens.length > MAX_NAME_TOKENS) tokens = tokens.slice(0, MAX_NAME_TOKENS)
  // Cắt bớt có thể để lại đuôi rác ("Ba rọi heo có"), nên dọn lại lần nữa.
  const joined = trimNameTail(tokens.join(' '))
  // Tên đã có dấu thì giữ nguyên; tên bị bỏ dấu thì khôi phục từ từ điển nhỏ.
  return hasDiacritics(joined) ? titleCase(joined) : restoreAccents(joined)
}

export function parseQuickAdd(input: string): ParsedFood {
  const raw = input.trim()
  const strippedExpiry = stripExpiry(raw)
  const withoutPrice = strippedExpiry.text
    .replace(/\s+\d[\d.,]*\s*(?:đ|vnd|k)?\s*$/i, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  const cleaned = stripNoise(withoutPrice)
  const split = splitQuantity(cleaned)
  const tidyName = cleanFoodName(split.name)
  const canonical = canonicalFood(tidyName) ?? canonicalFood(split.name)
  const displayName = canonical?.name ?? tidyName
  const inferred = inferFood(displayName)
  const unitInfo = normalizeUnit(split.qty, split.unit || canonical?.unit || inferred.unit)
  const lower = normalizeName(raw)

  let compartment = inferred.compartment
  if (lower.includes('ngan dong') || lower.includes('dong lanh') || lower.includes('cap dong')) {
    compartment = 'freezer'
  } else if (lower.includes('ngan mat') || lower.includes('ngan lanh')) {
    compartment = 'cooler'
  }

  const days = strippedExpiry.days ?? inferred.days
  const opened = lower.includes('da mo') || lower.includes('mo nap')

  return {
    name: displayName,
    qty: unitInfo.qty,
    unit: unitInfo.unit,
    category: canonical?.category ?? inferred.category,
    compartment,
    expiresAt: expiryFromDays(days),
    opened,
    nearEthylene: lower.includes('gan chuoi') || lower.includes('gan tao'),
    correctCompartment: true,
    note: undefined,
    daysLeft: days,
  }
}

/**
 * Một số dịch vụ trả bảng Markdown, hoá đơn thường thành bảng.
 * Đổi dòng bảng "| Sữa tươi | 2 | chai | 35.000 |" thành "2 chai Sữa tươi".
 */
function normalizeTableLine(line: string): string | null {
  // OCR.space với isTable=true trả các cột bằng tab.
  if (line.includes('\t')) {
    const cells = line.split('\t').map((cell) => cell.trim()).filter(Boolean)
    if (cells.length >= 2) return buildFromCells(cells)
  }

  if (line.includes('|')) {
    const cells = line
      .split('|')
      .map((cell) => cell.trim())
      .filter((cell) => cell !== '')
    if (cells.length < 2) return null
    // Dòng phân cách của bảng Markdown: | --- | --- |
    if (cells.every((cell) => /^:?-{2,}:?$/.test(cell))) return null
    // Dòng tiêu đề: không có ô số nào thì bỏ.
    if (!cells.some((cell) => /^\d+(?:[.,]\d+)?$/.test(cell))) return null
    return buildFromCells(cells)
  }

  return null
}

function buildFromCells(cells: string[]): string | null {
  const numeric = cells.findIndex((cell) => /^\d+(?:[.,]\d+)?$/.test(cell))
  if (numeric === -1) {
    const name = cells.find((cell) => /[a-zA-ZÀ-ỹ]/.test(cell) && cell.length > 2)
    return name ?? null
  }

  const qty = cells[numeric]
  const after = cells[numeric + 1]
  const unit = after && /^[a-zA-ZÀ-ỹ]{1,8}$/.test(after) ? after : ''

  const before = cells
    .slice(0, numeric)
    .reverse()
    .find((cell) => /[a-zA-ZÀ-ỹ]/.test(cell) && cell.length > 2)
  const name =
    before ?? cells.slice(numeric + 1).find((cell) => /[a-zA-ZÀ-ỹ]/.test(cell) && cell.length > 2)

  if (!name) return null
  return unit ? `${qty} ${unit} ${name}` : `${qty} ${name}`
}

export function parseReceipt(text: string): ParsedFood[] {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .map((line) => {
      const table = normalizeTableLine(line)
      if (table) return table
      // Dòng bảng không dùng được (tiêu đề, dòng kẻ) thì bỏ, không đoán thành tên món.
      if (line.includes('|') || line.includes('\t')) return ''
      return line
    })
    .filter(Boolean)

  const results: ParsedFood[] = []
  const seen = new Set<string>()

  for (const line of lines) {
    if (/^\[Note:/i.test(line)) continue
    if (/^(tổng|total|tiền|thanh toán|ngày|giờ|mã|số hóa đơn|cảm ơn|địa chỉ|đt|sđt)/i.test(line)) continue
    if (/^\d[\d.,\s]*$/.test(line)) continue
    if (line.length < 3) continue

    const normalized = normalizeName(line)
    if (seen.has(normalized)) continue

    const parsed = parseQuickAdd(line)
    if (parsed.name.length < 2) continue
    if (results.some((item) => normalizeName(item.name) === normalizeName(parsed.name))) continue

    seen.add(normalized)
    results.push(parsed)
  }

  return results
}
