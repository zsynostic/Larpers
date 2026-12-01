import { useState } from 'react'
import type { ShoppingItem } from '../types'
import { Icon } from './Icon'

interface ShoppingDrawerProps {
  items: ShoppingItem[]
  cooksPerMonth: number
  onRemove: (item: ShoppingItem) => void
  onAdd: (name: string, amount: number, unit: string) => void
  onBuy: (item: ShoppingItem) => void
  onClearChecked: () => void
}

export function ShoppingDrawer({
  items,
  cooksPerMonth,
  onRemove,
  onAdd,
  onBuy,
  onClearChecked,
}: ShoppingDrawerProps) {
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('1')
  const [unit, setUnit] = useState('phần')
  const open = items.filter((item) => !item.checked)
  const checked = items.filter((item) => item.checked)

  function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!name.trim()) return
    onAdd(name.trim(), Number(amount.replace(',', '.')) || 1, unit.trim() || 'phần')
    setName('')
    setAmount('1')
    setUnit('phần')
  }

  return (
    <div className="shopping-drawer">
      <div className="shopping-summary">
        <span className="shopping-count">{open.length}</span>
        <div>
          <strong>món cần mua</strong>
          <p>Gồm nguyên liệu thiếu từ gợi ý món và món bạn tự thêm.</p>
        </div>
      </div>

      <div className="shopping-list">
        {items.length === 0 ? (
          <div className="empty-state compact">
            <Icon name="cart" size={22} />
            <strong>Danh sách đang trống</strong>
            <p>Thêm món hoặc bấm “Thêm vào danh sách mua” ở thẻ gợi ý món.</p>
          </div>
        ) : null}

        {open.map((item) => (
          <div className="shopping-row" key={item.id}>
            <label className="shopping-check" title={`Đã mua ${item.name} và cất vào tủ`}>
              <input
                type="checkbox"
                checked={false}
                onChange={() => onBuy(item)}
                aria-label={`Đã mua ${item.name}`}
              />
              <span />
            </label>
            <div className="shopping-copy">
              <strong>{item.name}</strong>
              <small>
                {item.amount} {item.unit}
                {item.note ? ` · ${item.note}` : ''}
              </small>
            </div>
            <span className={`source-tag ${item.source}`}>
              {item.source === 'plan' ? 'Từ món' : item.source === 'staple' ? 'Định kỳ' : 'Tự thêm'}
            </span>
            <button
              type="button"
              className="remove-button"
              onClick={() => onRemove(item)}
              aria-label={`Xóa ${item.name}`}
            >
              <Icon name="close" size={14} />
            </button>
          </div>
        ))}

        {checked.length > 0 ? (
          <div className="shopping-checked">
            <div className="shopping-checked-head">
              <span>Đã mua · {checked.length}</span>
              <button type="button" onClick={onClearChecked}>
                Dọn danh sách
              </button>
            </div>
            <p className="shopping-checked-note">
              Bấm “Cất vào tủ” để thêm vào tủ, hoặc “Dọn danh sách” để bỏ qua.
            </p>
            {checked.map((item) => (
              <div className="shopping-row checked" key={item.id}>
                <label className="shopping-check">
                  <input type="checkbox" checked readOnly aria-label={`Đã mua ${item.name}`} />
                  <span />
                </label>
                <div className="shopping-copy">
                  <strong>{item.name}</strong>
                  <small>
                    {item.amount} {item.unit}
                  </small>
                </div>
                <button
                  type="button"
                  className="buy-button"
                  onClick={() => onBuy(item)}
                  title={`Cất ${item.name} vào tủ`}
                >
                  Cất vào tủ
                </button>
                <button
                  type="button"
                  className="remove-button"
                  onClick={() => onRemove(item)}
                  aria-label={`Xóa ${item.name}`}
                >
                  <Icon name="close" size={14} />
                </button>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      <form className="shopping-add" onSubmit={submit}>
        <span className="shopping-add-label">Thêm món</span>
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Ví dụ: hành lá"
          aria-label="Tên món cần mua"
        />
        <input
          className="amount-input"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          aria-label="Số lượng"
          inputMode="decimal"
        />
        <input
          className="unit-input"
          value={unit}
          onChange={(event) => setUnit(event.target.value)}
          aria-label="Đơn vị"
        />
        <button type="submit" className="primary-button compact">
          <Icon name="plus" size={14} />
          Thêm
        </button>
      </form>

    </div>
  )
}
