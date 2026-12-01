import { looksLikeUnit } from './parse'
import { inferReceiptUnit, isNonFood, trimNameTail } from './receiptUnits'

export type OcrProvider = 'ocrspace' | 'veryfi'

export interface OcrConfig {
  provider: OcrProvider
  /** Khoá OCR.space. Để trống thì dùng key demo. */
  ocrSpaceKey?: string
}

export const OCRSPACE_DEMO_KEY = 'helloworld'

interface VeryfiLineItem {
  description?: string
  quantity?: number | null
  unit_of_measure?: string | null
  total?: number | null
}

interface VeryfiDocument {
  vendor?: { name?: string | null }
  date?: string | null
  total?: number | null
  line_items?: VeryfiLineItem[]
}

function fileToBase64(file: File | Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = String(reader.result)
      resolve(result.slice(result.indexOf(',') + 1))
    }
    reader.onerror = () => reject(new Error('Không đọc được tệp ảnh.'))
    reader.readAsDataURL(file)
  })
}

async function readWithOcrSpace(file: File, key: string): Promise<string> {
  const form = new FormData()
  form.append('file', file)
  form.append('language', 'auto')
  form.append('OCREngine', '2')
  form.append('isTable', 'true')
  form.append('isOverlayRequired', 'false')
  form.append('scale', 'true')

  const response = await fetch('https://api.ocr.space/parse/image', {
    method: 'POST',
    headers: { apikey: key },
    body: form,
  })
  if (!response.ok) {
    throw new Error(`OCR.space trả mã ${response.status}`)
  }
  const data = (await response.json()) as {
    OCRExitCode?: number
    ErrorMessage?: string | string[]
    ParsedResults?: Array<{ ParsedText?: string }>
  }
  if (data.OCRExitCode !== 1) {
    const message = Array.isArray(data.ErrorMessage)
      ? data.ErrorMessage.join(' ')
      : data.ErrorMessage
    throw new Error(message || 'OCR.space không đọc được ảnh này.')
  }
  return (data.ParsedResults ?? []).map((page) => page.ParsedText ?? '').join('\n')
}

const NON_FOOD_LINE =
  /^(giam gia|chiết khấu|chiet khau|discount|vat|thue|thuế|phi|phí|ship|giao hang|giao hàng|tong|tổng|subtotal|total|tip)/i

/**
 * Veryfi trả JSON có cấu trúc. Đổi từng dòng hàng thành câu nhập nhanh.
 * Bỏ dòng giảm giá, thuế, phí. Lấy đơn vị từ ô riêng hoặc từ dòng thứ hai
 * của mô tả (Veryfi hay trả "Trứng gà\nquả").
 */
export function veryfiToText(doc: VeryfiDocument): string {
  const lines: string[] = []

  for (const item of doc.line_items ?? []) {
    const parts = (item.description ?? '')
      .split(/\r?\n/)
      .map((part) => part.trim())
      .filter(Boolean)
    if (parts.length === 0) continue

    const rawName = parts[0]
    if (typeof item.total === 'number' && item.total < 0) continue
    if (NON_FOOD_LINE.test(rawName)) continue
    if (isNonFood(rawName)) continue

    const name = trimNameTail(rawName)
    if (!name) continue

    const qty = typeof item.quantity === 'number' && item.quantity > 0 ? item.quantity : 1
    const explicit = (item.unit_of_measure ?? '').trim()
    const fromDescription = parts.slice(1).find((part) => looksLikeUnit(part)) ?? ''
    const unit = explicit || fromDescription || inferReceiptUnit(name, qty)

    lines.push(`${qty} ${unit} ${name}`)
  }

  return lines.join('\n')
}

async function readWithVeryfi(file: File): Promise<string> {
  const base64 = await fileToBase64(file)

  let response: Response
  try {
    response = await fetch('/api/veryfi', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ file_name: file.name || 'receipt', file_data: base64 }),
    })
  } catch {
    throw new Error('Không kết nối được dịch vụ đọc hoá đơn. Thử lại hoặc chọn dịch vụ khác.')
  }

  const data = (await response.json().catch(() => null)) as
    | (VeryfiDocument & { message?: string })
    | null

  if (!response.ok) {
    if (response.status === 404 || response.status === 503) {
      throw new Error('Dịch vụ đọc hoá đơn chưa sẵn sàng. Chọn OCR.space để tiếp tục.')
    }
    throw new Error(data?.message ?? `Dịch vụ trả mã ${response.status}`)
  }

  const text = veryfiToText(data ?? {})
  if (!text) {
    throw new Error('Không thấy món nào trên hoá đơn. Thử ảnh rõ hơn.')
  }
  return text
}

export async function readDocument(file: File, config: OcrConfig): Promise<string> {
  if (config.provider === 'veryfi') return readWithVeryfi(file)
  return readWithOcrSpace(file, config.ocrSpaceKey?.trim() || OCRSPACE_DEMO_KEY)
}

export async function veryfiAvailable(): Promise<boolean> {
  try {
    const response = await fetch('/api/ocr-status')
    if (!response.ok) return false
    const data = (await response.json()) as { veryfi?: boolean }
    return Boolean(data.veryfi)
  } catch {
    return false
  }
}

export function describeOcrError(error: unknown): string {
  const message =
    error instanceof Error ? error.message : typeof error === 'string' ? error : 'Lỗi không rõ'

  if (/insufficient|payment|402|billing/i.test(message)) {
    return 'Dịch vụ này chưa có hạn mức. Chọn OCR.space để tiếp tục.'
  }
  if (/input_too_large|too large/i.test(message)) {
    return 'Ảnh quá lớn. Chụp lại ở độ phân giải thấp hơn.'
  }
  if (/rate|limit|429|E10|E11|E584/i.test(message)) {
    return 'Đã chạm giới hạn miễn phí. Thử lại sau ít phút hoặc dùng key riêng.'
  }
  if (/401|Not Authorized/i.test(message)) {
    return 'Khoá chưa đúng. Kiểm tra lại trong phần cài đặt.'
  }
  if (/không thấy món|không đọc được|Không thấy/i.test(message)) {
    return 'Không đọc được món nào. Thử ảnh rõ hơn hoặc nhập tay.'
  }
  return 'Chưa đọc được ảnh này. Thử lại hoặc nhập tay.'
}
