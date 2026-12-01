import { useEffect, useState } from 'react'
import type { PlanMeal } from '../types'
import { Icon } from './Icon'

interface RecipeModalProps {
  meal: PlanMeal
  onClose: () => void
  onCook: (meal: PlanMeal) => void
  onAddMissing: (meal: PlanMeal) => void
}

export function RecipeModal({ meal, onClose, onCook, onAddMissing }: RecipeModalProps) {
  const [checked, setChecked] = useState<number[]>([])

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

  function toggleStep(index: number) {
    setChecked((current) =>
      current.includes(index) ? current.filter((value) => value !== index) : [...current, index],
    )
  }

  return (
    <div className="modal-overlay" role="presentation" onMouseDown={onClose}>
      <section
        className="recipe-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="recipe-modal-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button className="modal-close" type="button" onClick={onClose} aria-label="Đóng công thức">
          <Icon name="close" size={19} />
        </button>

        <div className="recipe-modal-hero">
          <img src={meal.recipe.image} alt="" />
          <div className="recipe-modal-hero-copy">
            <p className="eyebrow">Công thức từ tủ nhà</p>
            <h2 id="recipe-modal-title">{meal.recipe.name}</h2>
            <p>{meal.recipe.description}</p>
          </div>
        </div>

        <div className="recipe-modal-body">
          <div className="recipe-modal-meta">
            <span>
              <Icon name="clock" size={15} />
              {meal.recipe.prepTimeMin} phút
            </span>
            <span>
              <Icon name="flame" size={15} />
              {meal.recipe.steps.length} bước
            </span>
            <span>
              <Icon name="users" size={15} />
              2–3 người
            </span>
          </div>

          <div className="recipe-modal-grid">
            <div>
              <h3>Nguyên liệu</h3>
              <ul className="ingredient-list">
                {meal.recipe.req.map((ingredient) => {
                  const available = meal.available.includes(ingredient.name)
                  return (
                    <li className={available ? 'available' : 'missing'} key={ingredient.name}>
                      <span className="ingredient-check">
                        <Icon name={available ? 'check' : 'cart'} size={12} />
                      </span>
                      <span>{ingredient.name}</span>
                      <strong>
                        {ingredient.amount} {ingredient.unit}
                      </strong>
                      <small>{available ? 'đang có' : 'cần mua'}</small>
                    </li>
                  )
                })}
              </ul>

              {meal.optional.length > 0 ? (
                <p className="optional-note">
                  Gia vị an toàn: {meal.optional.join(', ')}.
                </p>
              ) : null}
            </div>

            <div>
              <h3>Các bước</h3>
              <ol className="step-list">
                {meal.recipe.steps.map((step, index) => (
                  <li key={step} className={checked.includes(index) ? 'done' : ''}>
                    <button
                      className="step-check"
                      type="button"
                      onClick={() => toggleStep(index)}
                      aria-pressed={checked.includes(index)}
                      aria-label={`Đánh dấu bước ${index + 1}`}
                    >
                      {checked.includes(index) ? <Icon name="check" size={12} /> : index + 1}
                    </button>
                    <p>{step}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {meal.missing.length > 0 ? (
            <div className="modal-missing">
              <Icon name="cart" size={16} />
              <p>
                Còn thiếu: <strong>{meal.missing.join(', ')}</strong>. Bạn vẫn có thể nấu và chỉ trừ
                phần đang có trong tủ.
              </p>
              <button type="button" className="inline-link" onClick={() => onAddMissing(meal)}>
                Thêm vào danh sách mua
              </button>
            </div>
          ) : null}
        </div>

        <footer className="recipe-modal-footer">
          <button className="secondary-button" type="button" onClick={onClose}>
            Để sau
          </button>
          <button className="primary-button" type="button" onClick={() => onCook(meal)}>
            Nấu xong · trừ kho
            <Icon name="check" size={15} />
          </button>
        </footer>
      </section>
    </div>
  )
}
