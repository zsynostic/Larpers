import { describe, expect, it } from 'vitest'
import { veryfiToText } from '../src/lib/ocr'
import { parseReceipt } from '../src/lib/parse'
import { formatQty } from '../src/lib/format'
import { inferReceiptUnit, trimNameTail } from '../src/lib/receiptUnits'

interface Row {
  description: string
  quantity: number | null
  unit_of_measure?: string | null
  total?: number
}

function parse(rows: Row[]): string[] {
  const text = veryfiToText({ line_items: rows })
  return parseReceipt(text).map((item) => `${item.name} | ${formatQty(item.qty)} ${item.unit}`)
}

describe('units from real receipts', () => {
  it('treats decimals as weight, not count', () => {
    expect(inferReceiptUnit('CAM VÀNG', 1.898)).toBe('kg')
    expect(inferReceiptUnit('BA RỌI HEO', 1.422)).toBe('kg')
    expect(inferReceiptUnit('XÀ LÁCH BÚP MỞ', 0.4)).toBe('kg')
  })

  it('uses packaging words from the name', () => {
    expect(inferReceiptUnit('NƯỚC TĂNG LỰC CARABAO LON 240', 1)).toBe('lon')
    expect(inferReceiptUnit('XÚC XÍCH GÓI 450G', 1)).toBe('gói')
    expect(inferReceiptUnit('MUỐI ĂN VISACO GÓI', 2)).toBe('gói')
  })

  it('uses natural units for countable food', () => {
    expect(inferReceiptUnit('TRỨNG VỊT', 30)).toBe('quả')
    expect(inferReceiptUnit('CHANH', 5)).toBe('quả')
    expect(inferReceiptUnit('HÀNH LÁ', 2)).toBe('nhánh')
  })
})

describe('name tail cleanup', () => {
  it('drops stray punctuation and fragments', () => {
    expect(trimNameTail('Cải bẹ xanh -')).toBe('Cải bẹ xanh')
    expect(trimNameTail('BÍ ĐỎ HO LO')).toBe('BÍ ĐỎ')
    expect(trimNameTail('THIT TOM THE')).toBe('THIT TOM THE')
    expect(trimNameTail('MUỐI ĂN VISACO GÓI')).toBe('MUỐI ĂN VISACO')
  })

  it('keeps short real words', () => {
    expect(trimNameTail('KHỔ QUA')).toBe('KHỔ QUA')
    expect(trimNameTail('ĐÙI TÔI GÀ')).toBe('ĐÙI TÔI GÀ')
  })
})

describe('Bách Hoá Xanh receipts', () => {
  it('reads the photographed bill', () => {
    expect(
      parse([
        { description: 'TRỨNG VỊT', quantity: 30, total: 129000 },
        { description: 'MUỐI HẠT BẠC LIÊU 500GAM', quantity: 1, total: 3700 },
        { description: 'MUỐI ĂN VISACO GÓI 7906', quantity: 2, total: 16000 },
        { description: 'CAM VÀNG', quantity: 1.898, total: 93002 },
        { description: 'BA RỌI HEO CÓ DA NHẬP KHẨU', quantity: 1.422, total: 234630 },
        { description: 'XÀ LÁCH BÚP MỞ', quantity: 0.4, total: 14000 },
        { description: 'THIT TOM THE', quantity: 0.48, total: 170880 },
        { description: 'XÚC XÍCH FRANKFURTER C.P GÓI 450G (AL)', quantity: 1, total: 72000 },
        { description: 'NƯỚC TĂNG LỰC CARABAO LON 240', quantity: 1, total: 9900 },
      ]),
    ).toEqual([
      'Trứng vịt | 30 quả',
      'Muối hạt bạc liêu | 1 gói',
      'Muối ăn visaco | 2 gói',
      'Cam vàng | 1,9 kg',
      'Ba rọi heo | 1,42 kg',
      'Xà lách búp mở | 0,4 kg',
      'Thịt tôm thẻ | 0,48 kg',
      'Xúc xích frankfurter | 1 gói',
      'Nước tăng lực carabao | 1 lon',
    ])
  })

  it('drops household items that are not food', () => {
    expect(
      parse([
        { description: 'GIẤY VỆ SINH KHÔNG LÕI SOFTLY LỌC 10 CUỘN – 2 LỚP – 19M', quantity: 1, total: 35000 },
        { description: 'NƯỚC RỬA CHÉN SUNLIGHT 750ML', quantity: 1, total: 32000 },
        { description: 'HÀNH LÁ (KG)', quantity: 0.256, total: 12800 },
      ]),
    ).toEqual(['Hành lá | 0,26 kg'])
  })

  it('reads a greens-only bill', () => {
    expect(
      parse([
        { description: 'XÀ LÁCH LOLO XANH(KG)', quantity: 0.16, total: 5600 },
        { description: 'NGO GAI-RAU OM', quantity: 0.058, total: 2900 },
        { description: 'NGÒ RÍ (Kg)', quantity: 0.116, total: 6032 },
        { description: 'ĐẬU BẮP(KG)', quantity: 0.508, total: 19304 },
        { description: 'HÀNH LÁ (KG)', quantity: 0.256, total: 12800 },
        { description: 'KHỔ QUA', quantity: 0.498, total: 22410 },
        { description: 'BẦU SAO', quantity: 1.174, total: 49308 },
      ]),
    ).toEqual([
      'Xà lách lolo xanh | 0,16 kg',
      'Ngò gai rau om | 0,06 kg',
      'Ngò rí | 0,12 kg',
      'Đậu bắp | 0,51 kg',
      'Hành lá | 0,26 kg',
      'Khổ qua | 0,5 kg',
      'Bầu sao | 1,17 kg',
    ])
  })

  it('reads a beer bill', () => {
    expect(
      parse([
        { description: 'SAPPORO Bia lon 500ml', quantity: 9, total: 28800 },
        { description: 'BUDWEISER Bia lon 500ml', quantity: 1, total: 32000 },
        { description: 'HUDA Bia lon 330ml', quantity: 2, total: 26800 },
      ]),
    ).toEqual(['Sapporo bia | 9 lon', 'Budweiser bia | 1 lon', 'Huda bia | 2 lon'])
  })
})
