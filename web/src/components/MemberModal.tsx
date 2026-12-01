import { useEffect, useState } from 'react'
import type { Member } from '../types'
import { Icon } from './Icon'

interface MemberModalProps {
  member?: Member
  onClose: () => void
  onSave: (member: Member) => void
}

const ALLERGENS = ['Tôm', 'Cá', 'Trứng', 'Sữa', 'Đậu phộng', 'Gluten']
const RISKS = [
  { id: 'gout', label: 'Gout' },
  { id: 'tieu_duong', label: 'Tiểu đường' },
]

export function MemberModal({ member, onClose, onSave }: MemberModalProps) {
  const [name, setName] = useState(member?.name ?? '')
  const [allergens, setAllergens] = useState<string[]>(member?.allergens ?? [])
  const [diet, setDiet] = useState<string[]>(member?.diet ?? [])
  const [risks, setRisks] = useState<string[]>(member?.healthRisks ?? [])
  const [error, setError] = useState('')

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

  function toggle(list: string[], value: string): string[] {
    return list.includes(value) ? list.filter((item) => item !== value) : [...list, value]
  }

  function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!name.trim()) {
      setError('Nhập tên thành viên.')
      return
    }
    onSave({
      id: member?.id ?? `m_${Date.now()}`,
      name: name.trim(),
      allergens,
      diet,
      healthRisks: risks,
    })
  }

  return (
    <div className="modal-overlay" role="presentation" onMouseDown={onClose}>
      <form
        className="member-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="member-title"
        onSubmit={submit}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="modal-head">
          <div>
            <p className="eyebrow">Hồ sơ gia đình</p>
            <h2 id="member-title">{member ? 'Sửa thành viên' : 'Thêm thành viên'}</h2>
          </div>
          <button className="modal-close inline" type="button" onClick={onClose} aria-label="Đóng">
            <Icon name="close" size={18} />
          </button>
        </header>

        <div className="modal-body">
          <label className="field wide">
            <span>Tên</span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Ví dụ: Bé Bi"
              autoFocus
            />
          </label>

          <div className="field wide">
            <span>Dị ứng</span>
            <div className="chip-select">
              {ALLERGENS.map((allergen) => (
                <button
                  key={allergen}
                  type="button"
                  className={allergens.includes(allergen) ? 'selected danger' : ''}
                  onClick={() => setAllergens((current) => toggle(current, allergen))}
                >
                  {allergen}
                </button>
              ))}
            </div>
          </div>

          <div className="field wide">
            <span>Chế độ ăn</span>
            <div className="chip-select">
              <button
                type="button"
                className={diet.includes('chay') ? 'selected green' : ''}
                onClick={() => setDiet((current) => toggle(current, 'chay'))}
              >
                Ăn chay
              </button>
            </div>
          </div>

          <div className="field wide">
            <span>Bệnh nền cần lưu ý</span>
            <div className="chip-select">
              {RISKS.map((risk) => (
                <button
                  key={risk.id}
                  type="button"
                  className={risks.includes(risk.id) ? 'selected amber' : ''}
                  onClick={() => setRisks((current) => toggle(current, risk.id))}
                >
                  {risk.label}
                </button>
              ))}
            </div>
          </div>

          {error ? <p className="form-error">{error}</p> : null}
        </div>

        <footer className="modal-footer">
          <span />
          <div className="modal-actions">
            <button className="secondary-button" type="button" onClick={onClose}>
              Hủy
            </button>
            <button className="primary-button" type="submit">
              Lưu hồ sơ
              <Icon name="check" size={15} />
            </button>
          </div>
        </footer>
      </form>
    </div>
  )
}
