import { useEffect, useMemo, useRef, useState } from 'react'
import type { InventoryItem, Member, ParsedFood } from '../types'
import {
  canonicalFood,
  categoryLabel,
  inferFood,
  isEthyleneProducer,
  isEthyleneSensitive,
} from '../data/shelfLife'
import { expiryFromDays } from '../data/seed'
import { matchesAllergen } from '../lib/engine'
import { cleanFoodName } from '../lib/parse'
import { estimateUnitPrice } from '../data/prices'
import { dateFromInput, dateInputValue } from '../lib/format'
import { Icon } from './Icon'

interface ItemModalProps {
  mode: 'add' | 'edit'
  initial?: InventoryItem
  parsed?: ParsedFood
  members: Member[]
  onClose: () => void
  onSave: (item: InventoryItem) => void
  onDelete?: (item: InventoryItem) => void
  onWaste?: (item: InventoryItem) => void
}

export function ItemModal({
  mode,
  initial,
  parsed,
  members,
  onClose,
  onSave,
  onDelete,
  onWaste,
}: ItemModalProps) {
  const [name, setName] = useState(initial?.name ?? parsed?.name ?? '')
  const [qty, setQty] = useState(String(initial?.qty ?? parsed?.qty ?? 1))
  const [unit, setUnit] = useState(initial?.unit ?? parsed?.unit ?? 'phần')
  // Để trống để ChefGuard tự gợi ý hạn theo loại đồ ăn.
  const [expiresAt, setExpiresAt] = useState(
    initial?.expiresAt
      ? dateInputValue(initial.expiresAt)
      : parsed?.expiresAt
        ? dateInputValue(parsed.expiresAt)
        : '',
  )
  const [compartment, setCompartment] = useState<InventoryItem['compartment']>(
    initial?.compartment ?? parsed?.compartment ?? 'cooler',
  )
  const [unitPrice, setUnitPrice] = useState(
    String(
      initial?.unitPrice ??
        estimateUnitPrice(
          initial?.name ?? parsed?.name ?? '',
          initial?.category ?? parsed?.category ?? 'khac',
          initial?.unit ?? parsed?.unit ?? 'phần',
        ),
    ),
  )
  const priceTouched = useRef(Boolean(initial?.unitPrice))
  const [opened, setOpened] = useState(initial?.opened ?? parsed?.opened ?? false)
  const [correctCompartment, setCorrectCompartment] = useState(
    initial?.correctCompartment ?? parsed?.correctCompartment ?? true,
  )
  const [note, setNote] = useState(initial?.note ?? '')
  const [error, setError] = useState('')
  const unitTouched = useRef(false)
  const compartmentTouched = useRef(false)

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

  const canonical = useMemo(() => canonicalFood(name), [name])
  const inferred = useMemo(() => inferFood(name), [name])
  const category = canonical?.category ?? inferred.category
  const ethylene = isEthyleneProducer(name)
    ? 'Món này sinh khí ethylene, rau củ để gần sẽ chín nhanh hơn.'
    : isEthyleneSensitive(name, category)
      ? 'Rau củ này nhạy cảm với ethylene, để gần chuối hoặc táo sẽ nhanh hỏng.'
      : ''

  const allergyHits = useMemo(() => {
    const hits = new Set<string>()
    for (const member of members) {
      for (const allergen of member.allergens) {
        if (matchesAllergen(name, allergen, category)) {
          hits.add(`${member.name} (${allergen})`)
        }
      }
    }
    return [...hits]
  }, [category, members, name])

  function handleNameChange(value: string) {
    setName(value)
    if (mode !== 'add' || value.trim().length < 2) return
    const resolved = canonicalFood(value)
    const guess = inferFood(value)
    if (!unitTouched.current) {
      setUnit(resolved?.unit ?? guess.unit)
    }
    if (!compartmentTouched.current) {
      setCompartment(guess.compartment)
    }
    if (!priceTouched.current) {
      const nextUnit = resolved?.unit ?? guess.unit
      setUnitPrice(String(estimateUnitPrice(resolved?.name ?? value, resolved?.category ?? guess.category, nextUnit)))
    }
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    const trimmed = name.trim()
    const numericQty = Number(qty.replace(',', '.'))
    if (!trimmed) {
      setError('Nhập tên thực phẩm trước.')
      return
    }
    if (!Number.isFinite(numericQty) || numericQty <= 0) {
      setError('Số lượng phải lớn hơn 0.')
      return
    }
    const resolved = canonicalFood(trimmed)
    const item: InventoryItem = {
      id: initial?.id ?? `inv_${Date.now()}`,
      name: resolved?.name ?? cleanFoodName(trimmed),
      category: resolved?.category ?? inferred.category,
      qty: Math.round(numericQty * 100) / 100,
      unit: unit.trim() || resolved?.unit || inferred.unit,
      expiresAt: expiresAt ? dateFromInput(expiresAt) : expiryFromDays(inferred.days),
      opened,
      correctCompartment,
      nearEthylene: initial?.nearEthylene ?? false,
      compartment,
      note: note.trim() || undefined,
      addedAt: initial?.addedAt ?? new Date().toISOString(),
      unitPrice: Math.max(0, Number(unitPrice.replace(',', '.')) || 0),
    }
    onSave(item)
  }

  const draft = (): InventoryItem => ({
    ...(initial ?? {
      id: 'draft',
      category,
      correctCompartment,
      nearEthylene: false,
      addedAt: new Date().toISOString(),
    }),
    name,
    qty: Number(qty.replace(',', '.')) || initial?.qty || 1,
    unit,
    expiresAt: expiresAt ? dateFromInput(expiresAt) : expiryFromDays(inferred.days),
    opened,
    correctCompartment,
    compartment,
    note: note.trim() || undefined,
  })

  return (
    <div className="modal-overlay" role="presentation" onMouseDown={onClose}>
      <form
        className="item-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="item-modal-title"
        onSubmit={handleSubmit}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="modal-head">
          <div>
            <p className="eyebrow">{mode === 'add' ? 'Thêm vào tủ' : 'Sửa món trong tủ'}</p>
            <h2 id="item-modal-title">{mode === 'add' ? 'Món vừa mua' : name || 'Chi tiết món'}</h2>
          </div>
          <button className="modal-close inline" type="button" onClick={onClose} aria-label="Đóng">
            <Icon name="close" size={18} />
          </button>
        </header>

        <div className="modal-body">
          <label className="field wide">
            <span>Tên thực phẩm</span>
            <input
              value={name}
              onChange={(event) => handleNameChange(event.target.value)}
              placeholder="Ví dụ: sữa tươi"
              autoFocus
            />
          </label>

          <div className="field-row">
            <label className="field">
              <span>Số lượng</span>
              <input value={qty} inputMode="decimal" onChange={(event) => setQty(event.target.value)} />
            </label>
            <label className="field">
              <span>Đơn vị</span>
              <input
                value={unit}
                onChange={(event) => {
                  unitTouched.current = true
                  setUnit(event.target.value)
                }}
              />
            </label>
            <label className="field">
              <span>Hạn dùng</span>
              <input type="date" value={expiresAt} onChange={(event) => setExpiresAt(event.target.value)} />
            </label>
          </div>

          <p className="expiry-suggest">
            <Icon name="calendar" size={14} />
            {expiresAt ? (
              <span>
                Để trống nếu muốn ChefGuard tự tính hạn.
              </span>
            ) : (
              <span>
                Để trống: tự tính <strong>{inferred.days} ngày</strong> cho {categoryLabel(category).toLocaleLowerCase('vi-VN')}.
              </span>
            )}
            <button
              type="button"
              className="inline-link"
              onClick={() => setExpiresAt(dateInputValue(expiryFromDays(inferred.days)))}
            >
              Dùng gợi ý
            </button>
          </p>

          <label className="field wide">
            <span>Đơn giá ước lượng (đồng / {unit || 'đơn vị'})</span>
            <input
              value={unitPrice}
              inputMode="numeric"
              onChange={(event) => {
                priceTouched.current = true
                setUnitPrice(event.target.value)
              }}
            />
          </label>

          <div className="field">
            <span>Để ở đâu</span>
            <div className="segmented">
              {[
                { id: 'cooler', label: 'Ngăn mát' },
                { id: 'freezer', label: 'Ngăn đông' },
                { id: 'pantry', label: 'Ngoài tủ' },
              ].map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={compartment === option.id ? 'selected' : ''}
                  onClick={() => {
                    compartmentTouched.current = true
                    setCompartment(option.id as InventoryItem['compartment'])
                  }}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="check-grid">
            <label className="check-line">
              <input type="checkbox" checked={opened} onChange={(event) => setOpened(event.target.checked)} />
              <span>
                <strong>Đã mở nắp</strong>
                <small>Tính lại hạn theo ngày mở</small>
              </span>
            </label>
            <label className="check-line">
              <input
                type="checkbox"
                checked={correctCompartment}
                onChange={(event) => setCorrectCompartment(event.target.checked)}
              />
              <span>
                <strong>Đúng ngăn</strong>
                <small>Sai ngăn sẽ giảm hạn còn 20%</small>
              </span>
            </label>
          </div>

          {ethylene ? (
            <p className="ethylene-note">
              <Icon name="leaf" size={14} />
              {ethylene}
            </p>
          ) : null}

          {mode === 'edit' ? (
            <label className="field wide">
              <span>Ghi chú</span>
              <input
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Ví dụ: chia thành 2 phần"
              />
            </label>
          ) : null}

          {allergyHits.length > 0 ? (
            <div className="allergy-inline">
              <Icon name="alert" size={17} />
              <p>
                Món này trùng dị ứng của <strong>{allergyHits.join(', ')}</strong>. Vẫn có thể cất
                vào tủ, nhưng ChefGuard sẽ không dùng để gợi ý món cho người đó.
              </p>
            </div>
          ) : null}

          {error ? <p className="form-error">{error}</p> : null}
        </div>

        <footer className="modal-footer">
          {mode === 'edit' ? (
            <div className="danger-actions">
              <button type="button" className="text-danger" onClick={() => onWaste?.(draft())}>
                <Icon name="trash" size={14} />
                Bỏ hỏng
              </button>
              <button type="button" className="text-muted" onClick={() => onDelete?.(draft())}>
                Xóa khỏi tủ
              </button>
            </div>
          ) : (
            <span />
          )}
          <div className="modal-actions">
            <button className="secondary-button" type="button" onClick={onClose}>
              Hủy
            </button>
            <button className="primary-button" type="submit">
              {mode === 'add' ? 'Thêm vào tủ' : 'Lưu thay đổi'}
              <Icon name="check" size={15} />
            </button>
          </div>
        </footer>
      </form>
    </div>
  )
}
