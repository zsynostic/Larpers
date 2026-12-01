import type { InventoryItem, PlanMeal } from '../types'
import { effectiveDaysForInventory } from '../lib/engine'
import { foodIcon } from '../lib/foodIcons'
import { formatDays, formatQty } from '../lib/format'
import { Icon } from './Icon'

interface ExpiryTrayProps {
  inventory: InventoryItem[]
  meal?: PlanMeal
  urgentDays: number
  onOpenRecipe: (meal: PlanMeal) => void
  onRescue: () => void
}

export function ExpiryTray({
  inventory,
  meal,
  urgentDays,
  onOpenRecipe,
  onRescue,
}: ExpiryTrayProps) {
  const urgent = [...inventory]
    .filter((item) => {
      if (item.qty <= 0) return false
      const days = effectiveDaysForInventory(item)
      return days >= 0 && days <= urgentDays
    })
    .sort((a, b) => effectiveDaysForInventory(a) - effectiveDaysForInventory(b))
    .slice(0, 4)

  if (urgent.length === 0) {
    return (
      <section className="expiry-tray calm" aria-label="Ưu tiên theo hạn dùng">
        <h2>Hôm nay tủ đang thong thả.</h2>
      </section>
    )
  }

  return (
    <section className="expiry-tray" aria-label="Ưu tiên theo hạn dùng">
      <h2 className="tray-title">
        Dùng trước,
        <br />
        đỡ bỏ phí.
      </h2>

      <button className="rescue-button" type="button" onClick={onRescue}>
        <Icon name="alert" size={16} />
        Cứu đồ khẩn cấp
      </button>

      <div className="tray-items">
        {urgent.map((item) => {
          const days = effectiveDaysForInventory(item)
          return (
            <div className="tray-item" key={item.id}>
              <img className="tray-item-icon" src={foodIcon(item.name, item.category)} alt="" />
              <strong className="tray-item-name">{item.name}</strong>
              <span className="tray-item-qty">
                {formatQty(item.qty)} {item.unit}
              </span>
              <span className={`tray-item-days ${days <= 1 ? 'danger' : ''}`}>
                {formatDays(days)}
              </span>
            </div>
          )
        })}
      </div>

      <div className="tray-recipe">
        {meal ? (
          <button
            className="tray-recipe-card"
            type="button"
            onClick={() => onOpenRecipe(meal)}
            aria-label={`Xem công thức ${meal.recipe.name}`}
          >
            <img src={meal.recipe.image} alt="" />
            <span className="tray-recipe-copy">
              <strong>{meal.recipe.name}</strong>
              <span>{meal.recipe.prepTimeMin} phút</span>
            </span>
            <Icon name="arrow" size={20} />
          </button>
        ) : (
          <div className="tray-recipe-card static">
            <span className="tray-recipe-copy">
              <strong>Chưa đủ nguyên liệu an toàn</strong>
            </span>
          </div>
        )}
      </div>

    </section>
  )
}
