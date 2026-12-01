import { describe, expect, it } from 'vitest'
import { veryfiToText } from '../src/lib/ocr'
import { parseReceipt } from '../src/lib/parse'

// Dữ liệu thật Veryfi trả về từ ảnh hoá đơn Bách Hoá Xanh.
const real = {
  line_items: [
    { description: 'TRỨNG VỊT', quantity: 30, unit_of_measure: null, total: 129000 },
    { description: 'MUỐI HẠT BẠC LIÊU 500GAM', quantity: 1, unit_of_measure: null, total: 3700 },
    { description: 'MUỐI ĂN VISACO GÓI 7906', quantity: 2, unit_of_measure: null, total: 16000 },
    { description: 'CAM VÀNG', quantity: 1.898, unit_of_measure: null, total: 93002 },
    { description: 'BA RỌI HEO CÓ DA NHẬP KHẨU', quantity: 1.422, unit_of_measure: null, total: 234630 },
    { description: 'XÀ LÁCH BÚP MỞ', quantity: 0.4, unit_of_measure: null, total: 14000 },
    { description: 'THIT TOM THE', quantity: 0.48, unit_of_measure: null, total: 170880 },
    { description: 'XÚC XÍCH FRANKFURTER C.P GÓI 450G (AL)', quantity: 1, unit_of_measure: null, total: 72000 },
    { description: 'NƯỚC TĂNG LỰC CARABAO LON 240', quantity: 1, unit_of_measure: null, total: 9900 },
    { description: 'GIẤY VỆ SINH KHÔNG LÕI SOFTLY LỌC 10 CUỘN – 2 LỚP – 19M', quantity: 1, unit_of_measure: null, total: 35000 },
  ],
}

describe('real Veryfi receipt', () => {
  it('reads quantities and units from a photographed bill', () => {
    const items = parseReceipt(veryfiToText(real))
    const byName = new Map(items.map((item) => [item.name.toLocaleLowerCase('vi-VN'), item]))

    expect(byName.get('trứng vịt')?.qty).toBe(30)
    expect(byName.get('trứng vịt')?.unit).toBe('quả')
    expect(byName.get('cam vàng')?.qty).toBeCloseTo(1.9, 1)
    expect(byName.get('cam vàng')?.unit).toBe('kg')
  })

  it('drops non-food lines such as toilet paper', () => {
    const items = parseReceipt(veryfiToText(real))
    const names = items.map((item) => item.name.toLocaleLowerCase('vi-VN'))
    expect(names.some((name) => name.includes('giấy vệ sinh'))).toBe(false)
  })
})
