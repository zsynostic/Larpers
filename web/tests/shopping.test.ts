import { describe, expect, it } from 'vitest'
import type { ShoppingItem } from '../src/types'
import { purchaseItem } from '../src/lib/shopping'

const make = (over: Partial<ShoppingItem> = {}): ShoppingItem => ({
  id: 'shop_1',
  name: 'Đậu phụ',
  amount: 2,
  unit: 'bìa',
  checked: false,
  source: 'plan',
  ...over,
})

describe('buying from the shopping list', () => {
  it('turns the checked item into fridge stock', () => {
    const items = [make(), make({ id: 'shop_2', name: 'Gạo', unit: 'kg', source: 'staple' })]
    const { shopping, incoming } = purchaseItem(items, items[0])

    expect(incoming.name).toBe('Đậu phụ')
    expect(incoming.qty).toBe(2)
    expect(incoming.unit).toBe('bìa')
    expect(incoming.category).toBe('dau_phu')
    expect(incoming.compartment).toBe('cooler')
  })

  it('removes the bought item and keeps the rest', () => {
    const items = [make(), make({ id: 'shop_2', name: 'Gạo', unit: 'kg' })]
    const { shopping } = purchaseItem(items, items[0])

    expect(shopping).toHaveLength(1)
    expect(shopping[0].id).toBe('shop_2')
  })

  it('keeps a note on staples', () => {
    const item = make({ id: 'shop_3', name: 'Gạo', unit: 'kg', source: 'staple' })
    const { incoming } = purchaseItem([item], item)
    expect(incoming.note).toBe('Mua định kỳ')
  })

  it('gives a new purchase a sensible expiry', () => {
    const item = make({ name: 'Trứng gà', amount: 10, unit: 'quả' })
    const { incoming } = purchaseItem([item], item)
    const days = (new Date(incoming.expiresAt).getTime() - Date.now()) / 86_400_000
    expect(days).toBeGreaterThan(10)
    expect(days).toBeLessThan(20)
  })
})
