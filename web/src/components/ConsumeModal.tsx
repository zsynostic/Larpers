import { useEffect, useMemo, useState } from 'react'
import type { InventoryItem } from '../types'
import { effectiveDaysForInventory } from '../lib/engine'
import { foodIcon } from '../lib/foodIcons'
import { formatDays, formatQty } from '../lib/format'
import { applyPartialUse, autoOpensOnUse, consumePresets, isCountUnit } from '../lib/items'
import { Icon } from './Icon'

interface ConsumeModalProps {
  item: InventoryItem
  onClose: () => void
  onConfirm: (item: InventoryItem, qty: number, wasted: boolean, opened: boolean) => void
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

export function ConsumeModal({ item, onClose, onConfirm }: ConsumeModalProps) {
  const [amount, setAmount] = useState('1')
  const [wasted, setWasted] = useState(false)
  const autoOpen = autoOpensOnUse(item)
  const opened = item.opened || autoOpen
  const countUnit = isCountUnit(item.unit)
  const numeric = Number(amount.replace(',', '.'))
  const valid =
    wasted ||
    (Number.isFinite(numeric) &&
      numeric > 0 &&
      numeric <= item.qty &&
      (!countUnit || Number.isInteger(numeric)))
  const days = effectiveDaysForInventory(item)

  const preview = useMemo(() => {
    if (wasted) return null
    const used = Number.isFinite(numeric) ? Math.min(item.qty, Math.max(0, numeric)) : 0
    const next = applyPartialUse(item, used, opened && !item.opened)
    return {
      remaining: next.qty,
      days: effectiveDaysForInventory(next),
      changedExpiry: next.expiresAt !== item.expiresAt,
    }
  }, [item, numeric, opened, wasted])

  const presets = useMemo(() => consumePresets(item.qty, item.unit), [item.qty, item.unit])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    document.body.classList.add('modal-open')
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.classList.remove('modal-open')
    }
  }, [onClose])

  return (
    <div className="modal-overlay" role="presentation" onMouseDown={onClose}>
      <section
        className="consume-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="consume-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="modal-head">
          <div className="consume-title-wrap">
            <span className="consume-icon">
              <img src={foodIcon(item.name, item.category)} alt="" />
            </span>
            <div>
              <p className="eyebrow">Cập nhật tủ</p>
              <h2 id="consume-title">{item.name}</h2>
              <p className="consume-sub">
                Còn {formatQty(item.qty)} {item.unit} · {formatDays(days)}
              </p>
            </div>
          </div>
          <button className="modal-close inline" type="button" onClick={onClose} aria-label="Đóng">
            <Icon name="close" size={18} />
          </button>
        </header>

        <div className="modal-body">
          <div className="field">
            <span>Đã dùng bao nhiêu?</span>
            <div className="consume-presets">
              {presets.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  className={round2(numeric) === preset.value ? 'selected' : ''}
                  onClick={() => setAmount(String(preset.value))}
                >
                  {preset.label}
                  {preset.label === `${formatQty(preset.value)} ${item.unit}` ? null : (
                    <small>
                      {formatQty(preset.value)} {item.unit}
                    </small>
                  )}
                </button>
              ))}
            </div>
          </div>

          <label className="field wide">
            <span>Số lượng chính xác (nếu biết)</span>
            <input
              value={amount}
              inputMode={countUnit ? 'numeric' : 'decimal'}
              step={countUnit ? 1 : 'any'}
              onChange={(event) => setAmount(event.target.value)}
            />
            {countUnit ? (
              <small className="field-hint">Món đếm rời nên chỉ dùng số nguyên.</small>
            ) : null}
          </label>

          {autoOpen || item.opened ? (
            <p className="auto-open-note">
              <Icon name="check" size={15} />
              {item.opened
                ? 'Đã tính hạn theo ngày mở nắp.'
                : 'Tự động tính lại hạn theo ngày mở nắp.'}
            </p>
          ) : null}

          <label className="check-line danger-check">
            <input
              type="checkbox"
              checked={wasted}
              onChange={(event) => setWasted(event.target.checked)}
            />
            <span>
              <strong>Món này bị bỏ hỏng</strong>
              <small>Ghi vào thống kê lãng phí thay vì bữa ăn</small>
            </span>
          </label>

          <p className="consume-note">
            {wasted
              ? 'Món sẽ được ghi nhận là bỏ hỏng và xóa khỏi tủ.'
              : preview
                ? preview.remaining <= 0
                  ? 'Món sẽ được dùng hết và xóa khỏi tủ.'
                  : `Còn lại ${formatQty(preview.remaining)} ${item.unit} · ${formatDays(preview.days)}${
                      opened && !item.opened
                        ? preview.changedExpiry
                          ? ' · hạn đã tính lại theo ngày mở'
                          : ' · hạn in trên bao bì vẫn sớm hơn hạn sau khi mở'
                        : ''
                    }`
                : ''}
          </p>
        </div>

        <footer className="modal-footer">
          <span />
          <div className="modal-actions">
            <button className="secondary-button" type="button" onClick={onClose}>
              Hủy
            </button>
            <button
              className="primary-button"
              type="button"
              disabled={!valid}
              onClick={() => onConfirm(item, wasted ? item.qty : numeric, wasted, opened)}
            >
              {wasted ? 'Ghi bỏ hỏng' : 'Cập nhật tủ'}
              <Icon name={wasted ? 'trash' : 'check'} size={15} />
            </button>
          </div>
        </footer>
      </section>
    </div>
  )
}
