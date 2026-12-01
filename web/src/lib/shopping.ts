import type { InventoryItem, ShoppingItem } from '../types'
import { inferFood } from '../data/shelfLife'
import { expiryFromDays } from '../data/seed'

export interface Purchase {
  /** Danh sách mua sau khi bỏ món vừa mua. */
  shopping: ShoppingItem[]
  /** Món mới để cất vào tủ. */
  incoming: InventoryItem
  /** Tên món, tiện cho thông báo. */
  name: string
}

/**
 * Mua một món trong danh sách: bỏ khỏi danh sách và trả về món để cất vào tủ.
 * Dùng chung cho ô tick và nút “Đã mua”, để hai cách bấm ra cùng kết quả.
 */
export function purchaseItem(
  items: ShoppingItem[],
  item: ShoppingItem,
  id = `inv_${Date.now()}`,
): Purchase {
  const inferred = inferFood(item.name)
  const incoming: InventoryItem = {
    id,
    name: item.name,
    category: inferred.category,
    qty: item.amount,
    unit: item.unit,
    expiresAt: expiryFromDays(inferred.days),
    opened: false,
    correctCompartment: true,
    nearEthylene: false,
    ethyleneRisk: false,
    compartment: inferred.compartment,
    note: item.source === 'staple' ? 'Mua định kỳ' : undefined,
    addedAt: new Date().toISOString(),
  }

  return {
    shopping: items.filter((current) => current.id !== item.id),
    incoming,
    name: item.name,
  }
}
