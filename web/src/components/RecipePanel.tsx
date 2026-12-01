import type { PlanMeal, PlanResult } from '../types'
import { formatVnd } from '../lib/format'
import { Icon } from './Icon'

interface RecipePanelProps {
  plan: PlanResult
  onOpenRecipe: (meal: PlanMeal) => void
  onCook: (meal: PlanMeal) => void
  onAddMissing: (meal: PlanMeal) => void
  comparison?: {
    monte: { name: string; waste: number }
    greedy: { name: string; waste?: number }
    same: boolean
  } | null
  skipToday: boolean
}

export function RecipePanel({
  plan,
  onOpenRecipe,
  onCook,
  onAddMissing,
  comparison,
  skipToday,
}: RecipePanelProps) {
  if (plan.status === 'SAFE_REFUSAL') {
    return (
      <aside className="recipe-column" id="recipes" aria-labelledby="recipe-title">
        <div className="safety-card">
          <span className="safety-mark">
            <Icon name="shield" size={22} />
          </span>
          <p className="eyebrow">Chặn an toàn</p>
          <h2 id="recipe-title">Chưa có món nào an toàn.</h2>
          <p>{plan.reason}</p>
          <p className="safety-suggestion">{plan.suggestion}</p>
        </div>
      </aside>
    )
  }

  const [featured, ...rest] = plan.schedule

  if (!featured) {
    return (
      <aside className="recipe-column" id="recipes" aria-labelledby="recipe-title">
        <div className="safety-card">
          <span className="safety-mark">
            <Icon name="bowl" size={22} />
          </span>
          <p className="eyebrow">Bếp đang chờ</p>
          <h2 id="recipe-title">Thêm vài món để có gợi ý.</h2>
          <p>Tủ cần ít nhất một nguyên liệu phù hợp với công thức an toàn của gia đình.</p>
        </div>
      </aside>
    )
  }

  const missing = featured.missing
  const reasons = featured.rescued.map((entry) => {
    const parsed = entry.match(/^(.*) \(còn (.+?) ngày\)$/)
    return parsed
      ? { name: parsed[1], days: parsed[2] }
      : { name: entry, days: '' }
  })

  return (
    <aside className="recipe-column" id="recipes" aria-labelledby="recipe-title">
      <div className="cook-panel">
        <div className="photo-hero">
          <img src={featured.recipe.image} alt="" />
          <span className="photo-label">Gợi ý tối nay</span>
          <span className="photo-time">
            <Icon name="clock" size={17} />
            {featured.recipe.prepTimeMin} phút
          </span>
          <div className="photo-title">
            <p className="eyebrow">Từ tủ nhà, nấu món này</p>
            <h2 id="recipe-title">{featured.recipe.name}</h2>
          </div>
        </div>

        <div className="cook-body">
          {skipToday ? (
            <p className="skip-note">
              <Icon name="check" size={14} />
              Đã bỏ qua bữa tối nay. Kế hoạch dưới đây dành cho ngày mai.
            </p>
          ) : null}

          {typeof featured.expectedWaste === 'number' ? (
            <div className="risk-metrics">
              <div className="risk-metric">
                <span>Thiệt hại dự kiến</span>
                <strong>{formatVnd(featured.expectedWaste)}</strong>
              </div>
              <div className={`risk-metric ${(featured.riskProb ?? 0) >= 60 ? 'danger' : ''}`}>
                <span>Rủi ro hỏng</span>
                <strong>{Math.round(featured.riskProb ?? 0)}%</strong>
              </div>
            </div>
          ) : null}

          {plan.separateDishes ? (
            <p className="separate-note">
              <Icon name="users" size={14} />
              {(plan.vegetarianMembers ?? []).join(', ')} ăn món chay riêng.
            </p>
          ) : null}

          <div className="why-box">
            <p className="why-heading">
              <Icon name="spark" size={16} />
              Vì sao gợi ý?
            </p>
            <div className="why-banners">
              {reasons.map((reason) => (
                <span className="why-banner" key={reason.name}>
                  <strong>{reason.name}</strong>
                  {reason.days ? <span className="why-banner-days">còn {reason.days} ngày</span> : null}
                </span>
              ))}
              <span className="why-banner why-banner-safe">
                <Icon name="shield" size={14} />
                <strong>An toàn</strong>
                <span>không chạm hồ sơ dị ứng</span>
              </span>
            </div>
          </div>

          <div className="recipe-meta">
            <span>
              <Icon name="flame" size={14} />
              {featured.recipe.steps.length} bước
            </span>
            <span>
              <Icon name="leaf" size={14} />
              {featured.available.length} món
            </span>
          </div>

          <div className="ingredient-chips" aria-label="Nguyên liệu">
            {featured.recipe.req.map((ingredient) => {
              const available = featured.available.includes(ingredient.name)
              return (
                <span
                  className={available ? 'ingredient-chip available' : 'ingredient-chip missing'}
                  key={ingredient.name}
                >
                  {available ? <Icon name="check" size={11} /> : <Icon name="cart" size={11} />}
                  {ingredient.name} ×{ingredient.amount}
                </span>
              )
            })}
          </div>

          {comparison ? (
            <div className="algo-compare">
              <p className="algo-compare-head">
                <Icon name="chart" size={13} />
                So sánh hai cách xếp hạng
              </p>
              {comparison.same ? (
                <p className="algo-same">Hai cách chọn cùng một món cho tối nay.</p>
              ) : (
                <>
                  <div className="algo-row selected">
                    <span>Monte Carlo</span>
                    <strong>{comparison.monte.name}</strong>
                    <em>{formatVnd(comparison.monte.waste)}</em>
                  </div>
                  <div className="algo-row">
                    <span>Cách cũ</span>
                    <strong>{comparison.greedy.name}</strong>
                    <em>
                      {comparison.greedy.waste !== undefined
                        ? formatVnd(comparison.greedy.waste)
                        : '—'}
                    </em>
                  </div>
                </>
              )}
            </div>
          ) : null}

          {missing.length > 0 ? (
            <p className="missing-note">
              Cần mua thêm: {missing.join(', ')}.{' '}
              <button type="button" className="inline-link" onClick={() => onAddMissing(featured)}>
                Thêm vào danh sách mua
              </button>
            </p>
          ) : (
            <p className="ready-note">
              <Icon name="check" size={13} />
              Đủ nguyên liệu trong tủ. Nấu xong sẽ tự trừ đúng phần đã dùng.
            </p>
          )}

          <div className="cook-actions">
            <button className="primary-button" type="button" onClick={() => onOpenRecipe(featured)}>
              Xem cách nấu
              <Icon name="arrow" size={15} />
            </button>
            <button className="secondary-button" type="button" onClick={() => onCook(featured)}>
              Nấu xong · trừ kho
            </button>
          </div>

        </div>
      </div>

      {rest.length > 0 ? (
        <div className="next-recipes">
          <div className="next-head">
            <strong>Cũng tận dụng được</strong>
            <span>Không lặp món</span>
          </div>
          {rest.slice(0, 2).map((meal) => (
            <div className="mini-recipe" key={meal.recipe.id}>
              <span className="mini-pic">
                <img src={meal.recipe.image} alt="" />
              </span>
              <span className="mini-copy">
                <strong>{meal.recipe.name}</strong>
                <span>
                  {meal.recipe.prepTimeMin} phút ·{' '}
                  {meal.missing.length > 0 ? `cần ${meal.missing.length} món` : 'đủ nguyên liệu'}
                </span>
              </span>
              <button className="mini-button" type="button" onClick={() => onOpenRecipe(meal)}>
                Xem món
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </aside>
  )
}
