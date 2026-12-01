import type { AppState, InventoryItem } from '../types'
import { estimateUnitPrice } from './prices'

export function startOfToday(): Date {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  return date
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

export function expiryFromDays(days: number): string {
  return addDays(startOfToday(), days).toISOString()
}

function seedItem(
  id: string,
  name: string,
  category: InventoryItem['category'],
  qty: number,
  unit: string,
  days: number,
  compartment: InventoryItem['compartment'],
  extra: Partial<InventoryItem> = {},
): InventoryItem {
  return {
    id,
    name,
    category,
    qty,
    unit,
    expiresAt: expiryFromDays(days),
    opened: false,
    correctCompartment: true,
    nearEthylene: false,
    ethyleneRisk: false,
    compartment,
    addedAt: new Date().toISOString(),
    unitPrice: estimateUnitPrice(name, category, unit),
    ...extra,
  }
}

export const DEFAULT_SETTINGS: AppState['settings'] = {
  urgentDays: 3,
  planMeals: 3,
  ethylene: true,
  onlyCookable: false,
  algorithm: 'monte',
  vegetarianMode: 'family',
  ocrProvider: 'veryfi',
  ocrSpaceKey: '',
}

export function createSeedState(): AppState {
  return {
    version: 1,
    settings: { ...DEFAULT_SETTINGS },
    household: {
      name: 'Nhà Huy',
      cooksPerMonth: 10,
      members: [
        { id: 'm1', name: 'Huy', allergens: [], diet: [], healthRisks: [] },
        { id: 'm2', name: 'Linh', allergens: ['Tôm'], diet: ['chay'], healthRisks: [] },
        { id: 'm3', name: 'Ông Nội', allergens: [], diet: [], healthRisks: ['gout'] },
        { id: 'm4', name: 'Bé Bi', allergens: ['Tôm'], diet: [], healthRisks: [] },
      ],
    },
    inventory: [
      seedItem('inv_01', 'Hành lá', 'rau', 4, 'nhánh', 1, 'cooler', {
        note: 'Rửa sạch, để ráo trước khi cất',
      }),
      seedItem('inv_02', 'Cà chua', 'rau', 4, 'quả', 2, 'cooler'),
      seedItem('inv_03', 'Đậu phụ', 'dau_phu', 1, 'bìa', 3, 'cooler', {
        note: 'Chưa mở',
      }),
      seedItem('inv_04', 'Sữa tươi', 'sua', 1, 'l', 12, 'cooler', {
        note: 'Chai 1 lít, chưa mở',
      }),
      seedItem('inv_05', 'Trứng gà', 'trung', 8, 'quả', 5, 'cooler', {
        note: '10 quả ban đầu, đã dùng 2',
      }),
      seedItem('inv_06', 'Hành tây', 'cu', 2, 'củ', 8, 'pantry', {
        note: 'Để riêng chuối, táo',
      }),
      seedItem('inv_07', 'Cà rốt', 'cu', 3, 'củ', 9, 'cooler'),
      seedItem('inv_08', 'Thịt ba chỉ', 'thit', 300, 'g', 12, 'freezer', {
        note: 'Chia thành 2 phần',
      }),
      seedItem('inv_09', 'Bắp ngọt', 'rau', 2, 'trái', 45, 'freezer', {
        note: 'Đông lạnh',
      }),
      seedItem('inv_10', 'Cơm nguội', 'com', 2, 'chén', 2, 'cooler'),
      seedItem('inv_11', 'Rau cải xanh', 'rau', 200, 'g', 3, 'cooler'),
    ],
    shopping: [
      {
        id: 'shop_01',
        name: 'Gạo',
        amount: 1,
        unit: 'kg',
        checked: false,
        source: 'staple',
        note: 'Còn ít',
      },
      {
        id: 'shop_02',
        name: 'Muối',
        amount: 1,
        unit: 'hũ',
        checked: false,
        source: 'staple',
        note: 'Dùng thường xuyên',
      },
    ],
    mealLog: [],
    wasteLog: [],
    usageLog: [],
  }
}
