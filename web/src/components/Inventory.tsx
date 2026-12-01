import { useMemo, useState } from 'react'
import type { Compartment, InventoryItem } from '../types'
import { effectiveDaysForInventory } from '../lib/engine'
import { FOOD_FILTERS, matchesFoodFilter, type FoodFilter } from '../lib/items'
import { normalizeName } from '../lib/normalize'
import { foodIcon } from '../lib/foodIcons'
import { expiryHint, expiryTone, formatDays, formatQty, isExpired } from '../lib/format'
import { Icon } from './Icon'

interface InventoryProps {
  inventory: InventoryItem[]
  onConsume: (item: InventoryItem) => void
  onEdit: (item: InventoryItem) => void
  onDelete: (item: InventoryItem) => void
  onAdd: () => void
  onClearAll: () => void
  /** Xác suất hỏng trong 3 ngày tới, khoá theo tên đã bỏ dấu. */
  spoilage?: Record<string, number>
}

const GROUPS: Array<{
  id: Compartment
  label: string
  meta: string
  icon: 'fridge' | 'leaf' | 'home'
}> = [
  { id: 'cooler', label: 'Ngăn mát', meta: '2–5°C', icon: 'fridge' },
  { id: 'freezer', label: 'Ngăn đông', meta: '−18°C', icon: 'leaf' },
  { id: 'pantry', label: 'Ngoài tủ', meta: 'Khô, thoáng', icon: 'home' },
]


function compartmentItems(inventory: InventoryItem[], compartment: Compartment): InventoryItem[] {
  return inventory
    .filter(
      (item) => item.compartment === compartment && item.qty > 0 && !isExpired(item),
    )
    .sort((a, b) => effectiveDaysForInventory(a) - effectiveDaysForInventory(b))
}

function Row({
  item,
  risk,
  onConsume,
  onEdit,
  onDelete,
}: {
  item: InventoryItem
  risk?: number
  onConsume: (item: InventoryItem) => void
  onEdit: (item: InventoryItem) => void
  onDelete: (item: InventoryItem) => void
}) {
  const days = effectiveDaysForInventory(item)
  const tone = expiryTone(item)
  const expired = days < 0
  const risky = !expired && (risk ?? 0) >= 0.6

  return (
    <div className={`item-row ${expired ? 'expired' : ''}`}>
      <div className="food">
        <span className="food-icon">
          <img src={foodIcon(item.name, item.category)} alt="" />
        </span>
        <span className="food-copy">
          <strong>{item.name}</strong>
          {item.opened ? <em className="food-flag">đã mở nắp</em> : null}
          {risky ? (
            <em
              className="food-flag risk"
              title="Xác suất hỏng trong 24 giờ tới, tính từ hạn dùng, trạng thái mở nắp và khí ethylene"
            >
              rủi ro hỏng {Math.round((risk ?? 0) * 100)}%
            </em>
          ) : null}
        </span>
      </div>
      <div className="qty">
        {formatQty(item.qty)} <small>{item.unit}</small>
      </div>
      <div className={`days ${tone}`}>
        {formatDays(days)}
        {expiryHint(item) ? <span>{expiryHint(item)}</span> : null}
      </div>
      <div className="row-actions">
        <button
          className="consume-button"
          type="button"
          onClick={() => onConsume(item)}
          aria-label={`Cập nhật ${item.name}`}
        >
          {expired ? 'Bỏ' : 'Dùng'}
        </button>
        <button
          className="edit-button"
          type="button"
          onClick={() => onEdit(item)}
          aria-label={`Sửa ${item.name}`}
          title={`Sửa ${item.name}`}
        >
          <Icon name="edit" size={14} />
        </button>
        <button
          className="edit-button danger"
          type="button"
          onClick={() => onDelete(item)}
          aria-label={`Xóa ${item.name}`}
          title={`Xóa ${item.name}`}
        >
          <Icon name="trash" size={14} />
        </button>
      </div>
    </div>
  )
}

export function Inventory({
  inventory,
  onConsume,
  onEdit,
  onDelete,
  onAdd,
  onClearAll,
  spoilage,
}: InventoryProps) {
  const [search, setSearch] = useState('')
  const [foodFilter, setFoodFilter] = useState<FoodFilter>('all')
  const activeItems = inventory.filter((item) => item.qty > 0)
  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('vi-VN')
    return activeItems.filter((item) => {
      if (!matchesFoodFilter(item, foodFilter)) return false
      if (!query) return true
      return item.name.toLocaleLowerCase('vi-VN').includes(query)
    })
  }, [activeItems, foodFilter, search])

  const expired = filtered.filter((item) => isExpired(item))

  return (
    <section className="inventory-panel" id="inventory" aria-labelledby="inventory-title">
      <div className="section-head">
        <div>
          <h2 id="inventory-title">Thực phẩm trong tủ</h2>
          <p>Món gần hết hạn xếp trước. Món quá hạn tách riêng ở cuối.</p>
        </div>
        <div className="section-tools">
          <label className="search-box">
            <Icon name="search" size={17} />
            <span className="sr-only">Tìm thực phẩm</span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Tìm món"
            />
          </label>
          <span className="count-pill">{activeItems.length} món</span>
          <button
            className="soft-button danger"
            type="button"
            onClick={onClearAll}
            disabled={activeItems.length === 0}
          >
            <Icon name="trash" size={15} />
            Xóa tất cả
          </button>
          <button className="soft-button" type="button" onClick={onAdd}>
            <Icon name="plus" size={15} />
            Thêm
          </button>
        </div>
      </div>

      <div className="food-filters" role="group" aria-label="Lọc nhanh thực phẩm">
        {FOOD_FILTERS.map((option) => (
          <button
            key={option.id}
            type="button"
            className={`filter-chip ${foodFilter === option.id ? 'selected' : ''}`}
            aria-pressed={foodFilter === option.id}
            onClick={() => setFoodFilter(option.id)}
          >
            {option.label}
          </button>
        ))}
      </div>

      {GROUPS.map((group) => {
        const items = compartmentItems(filtered, group.id)
        if (items.length === 0 && (search || foodFilter !== 'all')) return null
        return (
          <div className={`shelf shelf-${group.id}`} key={group.id}>
            <div className="shelf-head">
              <span className="shelf-icon">
                <Icon name={group.icon} size={16} />
              </span>
              <span className="shelf-name">{group.label}</span>
              <span className="shelf-count">{items.length} món</span>
              <span className="shelf-line" />
              <span className="shelf-temp">{group.meta}</span>
            </div>

            <div className="table-head" aria-hidden="true">
              <span>Thực phẩm</span>
              <span>Lượng còn</span>
              <span>Hạn dùng</span>
              <span />
            </div>

            {items.length === 0 ? (
              <div className="shelf-empty">
                <Icon name="leaf" size={18} />
                <span>Chưa có món nào ở {group.label.toLocaleLowerCase('vi-VN')}.</span>
              </div>
            ) : (
              items.map((item) => (
                <Row
                  key={item.id}
                  item={item}
                  risk={spoilage?.[normalizeName(item.name)]}
                  onConsume={onConsume}
                  onEdit={onEdit}
                  onDelete={onDelete}
                />
              ))
            )}
          </div>
        )
      })}

      {expired.length > 0 ? (
        <div className="shelf shelf-expired" id="expired">
          <div className="shelf-head">
            <span className="shelf-icon danger">
              <Icon name="alert" size={16} />
            </span>
            <span className="shelf-name">Đã hết hạn</span>
            <span className="shelf-count">{expired.length} món</span>
            <span className="shelf-line" />
            <span className="shelf-temp">không dùng để nấu</span>
          </div>
          <div className="table-head" aria-hidden="true">
            <span>Thực phẩm</span>
            <span>Lượng còn</span>
            <span>Hạn dùng</span>
            <span />
          </div>
          {expired.map((item) => (
            <Row
              key={item.id}
              item={item}
              risk={spoilage?.[normalizeName(item.name)]}
              onConsume={onConsume}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </div>
      ) : null}

    </section>
  )
}
