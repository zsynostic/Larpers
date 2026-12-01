import type { Household } from '../types'
import { todayLabel } from '../lib/format'
import { Icon } from './Icon'

interface TopBarProps {
  household: Household
  shoppingCount: number
  onHome: () => void
  onOpenShopping: () => void
  onOpenChat: () => void
  chatOpen: boolean
  onOpenProfile: () => void
  onOpenStats: () => void
  onOpenSettings: () => void
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/)
  return parts[parts.length - 1]?.charAt(0).toLocaleUpperCase('vi-VN') ?? '?'
}

export function TopBar({
  household,
  shoppingCount,
  onHome,
  onOpenShopping,
  onOpenChat,
  chatOpen,
  onOpenProfile,
  onOpenStats,
  onOpenSettings,
}: TopBarProps) {
  const visible = household.members.slice(0, 3)
  const extra = Math.max(0, household.members.length - visible.length)

  return (
    <header className="topbar">
      <button className="brand" type="button" onClick={onHome} aria-label="ChefGuard, về đầu trang">
        <span className="brandmark">CG</span>
        <span className="brand-copy">
          <span className="brandname">ChefGuard</span>
          <span className="brandcaption">Bếp nhà mình</span>
        </span>
      </button>

      <div className="topright">
        <span className="today-label">{todayLabel()}</span>
        <button
          className={`chat-chip ${chatOpen ? 'active' : ''}`}
          type="button"
          onClick={onOpenChat}
          aria-expanded={chatOpen}
        >
          <Icon name="chat" size={17} />
          <span>Hỏi ChefGuard</span>
        </button>
        <button className="shopping-chip" type="button" onClick={onOpenShopping}>
          <Icon name="cart" size={17} />
          <span>Danh sách mua</span>
          {shoppingCount > 0 ? <b>{shoppingCount}</b> : null}
        </button>
        <button className="household-chip" type="button" onClick={onOpenProfile} aria-label="Mở hồ sơ gia đình">
          <span className="household-name">{household.name}</span>
          <span className="faces" aria-hidden="true">
            {visible.map((member) => (
              <span className="face" key={member.id}>
                {initials(member.name)}
              </span>
            ))}
            {extra > 0 ? <span className="face more">+{extra}</span> : null}
          </span>
          <Icon name="chevron" size={14} />
        </button>
        <button className="icon-button" type="button" onClick={onOpenStats} aria-label="Mở thống kê">
          <Icon name="chart" size={18} />
        </button>
        <button className="icon-button" type="button" onClick={onOpenSettings} aria-label="Mở cài đặt">
          <Icon name="settings" size={18} />
        </button>
      </div>
    </header>
  )
}
