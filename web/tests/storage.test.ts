import { beforeEach, describe, expect, it } from 'vitest'
import type { AppState } from '../src/types'
import { loadState, saveState, STORAGE_KEY } from '../src/lib/storage'
import { createSeedState } from '../src/data/seed'

/** localStorage giả để chạy trong môi trường node. */
function installStorage() {
  const store = new Map<string, string>()
  const localStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value)
    },
    removeItem: (key: string) => {
      store.delete(key)
    },
  }
  // @ts-expect-error gán window tối thiểu cho test
  globalThis.window = { localStorage }
  return store
}

describe('state persistence', () => {
  beforeEach(() => {
    installStorage()
  })

  it('keeps cooked meals after saving and loading', () => {
    const state: AppState = {
      ...createSeedState(),
      mealLog: [
        {
          id: 'meal_1',
          date: new Date().toISOString(),
          recipeId: 'r01',
          recipeName: 'Cà chua trứng đậu phụ',
          usedCount: 4,
          rescued: [],
          wastedCount: 0,
        },
      ],
    }

    saveState(state)
    const loaded = loadState()

    expect(loaded.mealLog).toHaveLength(1)
    expect(loaded.mealLog[0].usedCount).toBe(4)
  })

  it('keeps used and wasted entries after saving and loading', () => {
    const state: AppState = {
      ...createSeedState(),
      usageLog: [
        {
          id: 'usage_1',
          date: new Date().toISOString(),
          itemName: 'Hành lá',
          qty: 1,
          unit: 'nhánh',
          reason: 'used',
        },
        {
          id: 'usage_2',
          date: new Date().toISOString(),
          itemName: 'Cơm nguội',
          qty: 2,
          unit: 'chén',
          reason: 'wasted',
        },
      ],
      wasteLog: [
        {
          id: 'waste_1',
          date: new Date().toISOString(),
          itemName: 'Cơm nguội',
          qty: 2,
          unit: 'chén',
        },
      ],
    }

    saveState(state)
    const loaded = loadState()

    expect(loaded.usageLog).toHaveLength(2)
    expect(loaded.usageLog.filter((entry) => entry.reason === 'wasted')).toHaveLength(1)
    expect(loaded.wasteLog).toHaveLength(1)
  })

  it('does not wipe the log when stored data is missing those arrays', () => {
    const raw = { ...createSeedState(), mealLog: undefined, usageLog: undefined }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(raw))

    const loaded = loadState()

    expect(Array.isArray(loaded.mealLog)).toBe(true)
    expect(Array.isArray(loaded.usageLog)).toBe(true)
  })
})
