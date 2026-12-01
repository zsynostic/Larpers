import type { MealLog, UsageLog } from '../types'
import { localDayKey } from '../lib/format'
import { Icon } from './Icon'

interface StatsDrawerProps {
  mealLog: MealLog[]
  usageLog: UsageLog[]
}

function lastSevenDays() {
  const days: Date[] = []
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  for (let index = 6; index >= 0; index -= 1) {
    const day = new Date(today)
    day.setDate(day.getDate() - index)
    days.push(day)
  }
  return days
}

/** Ngày ghi trong log cũng phải so theo lịch máy, không theo UTC. */
function entryDay(iso: string): string {
  return localDayKey(new Date(iso))
}

function dayKey(date: Date): string {
  return localDayKey(date)
}

export function StatsDrawer({ mealLog, usageLog }: StatsDrawerProps) {
  const totalMeals = mealLog.length
  const manualUsed = usageLog.filter((entry) => entry.reason === 'used').length
  const manualWasted = usageLog.filter((entry) => entry.reason === 'wasted').length
  const used = mealLog.reduce((sum, entry) => sum + entry.usedCount, 0) + manualUsed
  const wasted = manualWasted
  const total = used + wasted
  const savedRate = total > 0 ? Math.round((used / total) * 100) : 100
  const days = lastSevenDays()
  const max = Math.max(
    1,
    ...days.map(
      (day) =>
        mealLog
          .filter((entry) => entryDay(entry.date) === dayKey(day))
          .reduce((sum, entry) => sum + entry.usedCount, 0) +
        usageLog.filter(
          (entry) => entryDay(entry.date) === dayKey(day) && entry.reason === 'used',
        ).length +
        usageLog.filter(
          (entry) => entryDay(entry.date) === dayKey(day) && entry.reason === 'wasted',
        ).length,
    ),
  )

  const recent = [
    ...mealLog.map((entry) => ({
      id: entry.id,
      date: entry.date,
      label: entry.recipeName,
      detail: `−${entry.usedCount} nguyên liệu`,
      type: 'meal' as const,
    })),
    ...usageLog.map((entry) => ({
      id: entry.id,
      date: entry.date,
      label: entry.itemName,
      detail:
        entry.reason === 'wasted'
          ? `Bỏ hỏng ${entry.qty} ${entry.unit}`
          : `Đã dùng ${entry.qty} ${entry.unit}`,
      type: entry.reason === 'wasted' ? ('waste' as const) : ('used' as const),
    })),
  ]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 8)

  return (
    <div className="stats-drawer">
      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-icon green">
            <Icon name="bowl" size={18} />
          </span>
          <strong>{totalMeals}</strong>
          <span>bữa đã nấu</span>
        </div>
        <div className="stat-card">
          <span className="stat-icon leaf">
            <Icon name="leaf" size={18} />
          </span>
          <strong>{used}</strong>
          <span>nguyên liệu đã dùng</span>
        </div>
        <div className="stat-card">
          <span className="stat-icon amber">
            <Icon name="trash" size={18} />
          </span>
          <strong>{wasted}</strong>
          <span>món bỏ hỏng</span>
        </div>
        <div className="stat-card">
          <span className="stat-icon blue">
            <Icon name="chart" size={18} />
          </span>
          <strong>{savedRate}%</strong>
          <span>tỷ lệ tận dụng</span>
        </div>
      </div>

      <section className="stats-section">
        <div className="stats-section-head">
          <div>
            <h3>Bảy ngày gần đây</h3>
            <p>Mỗi cột là số nguyên liệu được dùng hoặc bỏ hỏng.</p>
          </div>
          <div className="chart-legend">
            <span><i className="legend-dot used" />Đã dùng</span>
            <span><i className="legend-dot wasted" />Bỏ hỏng</span>
          </div>
        </div>
        <div className="bar-chart">
          {days.map((day) => {
            const key = dayKey(day)
            const usedCount =
              mealLog
                .filter((entry) => entryDay(entry.date) === key)
                .reduce((sum, entry) => sum + entry.usedCount, 0) +
              usageLog.filter(
                (entry) => entryDay(entry.date) === key && entry.reason === 'used',
              ).length
            const wasteCount = usageLog.filter(
              (entry) => entryDay(entry.date) === key && entry.reason === 'wasted',
            ).length
            return (
              <div className="bar-col" key={key}>
                <div className="bar-stack">
                  <span
                    className="bar used"
                    style={{ height: `${Math.max(4, (usedCount / max) * 100)}%` }}
                    title={`${usedCount} nguyên liệu đã dùng`}
                  />
                  <span
                    className="bar wasted"
                    style={{ height: `${Math.max(2, (wasteCount / max) * 100)}%` }}
                    title={`${wasteCount} món bỏ hỏng`}
                  />
                </div>
                <span className="bar-label">
                  {new Intl.DateTimeFormat('vi-VN', { weekday: 'short' }).format(day)}
                </span>
              </div>
            )
          })}
        </div>
      </section>

      <section className="stats-section">
        <div className="stats-section-head">
          <div>
            <h3>Hoạt động gần đây</h3>
            <p>Ghi khi bạn nấu xong hoặc đánh dấu bỏ hỏng.</p>
          </div>
        </div>
        {recent.length === 0 ? (
          <div className="empty-state compact">
            <Icon name="chart" size={22} />
            <strong>Chưa có hoạt động</strong>
            <p>Nấu một món từ gợi ý để bắt đầu theo dõi.</p>
          </div>
        ) : (
          <div className="activity-list">
            {recent.map((entry) => (
              <div className="activity-row" key={entry.id}>
                <span className={`activity-dot ${entry.type}`} />
                <div>
                  <strong>{entry.label}</strong>
                  <small>
                    {new Intl.DateTimeFormat('vi-VN', {
                      day: '2-digit',
                      month: '2-digit',
                    }).format(new Date(entry.date))}{' '}
                    · {entry.detail}
                  </small>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
