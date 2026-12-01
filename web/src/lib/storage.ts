import type { AppState } from '../types'
import { canonicalFood } from '../data/shelfLife'
import { createSeedState, DEFAULT_SETTINGS } from '../data/seed'
import { estimateUnitPrice } from '../data/prices'

const STALE_NOTE = /đã mở nắp|tính hạn lại|đang để đúng ngăn|đông lạnh|chưa mở/i

/** Sửa dữ liệu cũ đã lưu trên máy: tên sai chính tả, nhãn mở nắp gắn nhầm. */
function migrate(state: AppState): AppState {
  return {
    ...state,
    inventory: state.inventory.map((item) => {
      const canonical = canonicalFood(item.name)
      const note = item.note && STALE_NOTE.test(item.note) ? undefined : item.note
      const name = canonical?.name ?? item.name
      const category = canonical?.category ?? item.category
      return {
        ...item,
        name,
        category,
        note,
        ethyleneRisk: item.ethyleneRisk ?? item.nearEthylene ?? false,
        unitPrice:
          typeof item.unitPrice === 'number' && item.unitPrice > 0
            ? item.unitPrice
            : estimateUnitPrice(name, category, item.unit),
      }
    }),
  }
}

export const STORAGE_KEY = 'chefguard.state.v1'

export function loadState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return createSeedState()
    const parsed = JSON.parse(raw) as AppState
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.inventory)) {
      return createSeedState()
    }
    return migrate({
      ...createSeedState(),
      ...parsed,
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
      household: { ...createSeedState().household, ...parsed.household },
      shopping: Array.isArray(parsed.shopping) ? parsed.shopping : [],
      mealLog: Array.isArray(parsed.mealLog) ? parsed.mealLog : [],
      wasteLog: Array.isArray(parsed.wasteLog) ? parsed.wasteLog : [],
      usageLog: Array.isArray(parsed.usageLog) ? parsed.usageLog : [],
    })
  } catch {
    return createSeedState()
  }
}

export function saveState(state: AppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // The app still works when storage is unavailable.
  }
}

export function clearState(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Ignore private mode failures.
  }
}
