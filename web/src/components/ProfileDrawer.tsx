import type { Household, Member } from '../types'
import { Icon } from './Icon'

interface ProfileDrawerProps {
  household: Household
  onUpdate: (next: Household) => void
  onAddMember: () => void
  onEditMember: (member: Member) => void
  onDeleteMember: (member: Member) => void
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/)
  return parts[parts.length - 1]?.charAt(0).toLocaleUpperCase('vi-VN') ?? '?'
}

export function ProfileDrawer({
  household,
  onUpdate,
  onAddMember,
  onEditMember,
  onDeleteMember,
}: ProfileDrawerProps) {
  const allergens = [...new Set(household.members.flatMap((member) => member.allergens))]

  return (
    <div className="profile-drawer">
      <section className="profile-card household-card">
        <label className="field wide">
          <span>Tên nhà</span>
          <input
            value={household.name}
            onChange={(event) => onUpdate({ ...household, name: event.target.value })}
            placeholder="Nhà Huy"
          />
        </label>
        <label className="field wide">
          <span>Số bữa nấu mỗi tháng</span>
          <input
            type="number"
            min={1}
            max={60}
            value={household.cooksPerMonth}
            onChange={(event) =>
              onUpdate({
                ...household,
                cooksPerMonth: Math.max(1, Number(event.target.value) || 1),
              })
            }
          />
        </label>
        <p className="profile-hint">
          Dùng để nhắc mua gia vị theo nhịp nấu thực tế, không bắt cân từng gram.
        </p>
      </section>

      <section className="profile-card">
        <div className="profile-card-head">
          <div>
            <h3>Thành viên</h3>
            <p>{household.members.length} người · hồ sơ dị ứng dùng để lọc món</p>
          </div>
          <button className="soft-button" type="button" onClick={onAddMember}>
            <Icon name="plus" size={14} />
            Thêm
          </button>
        </div>

        <div className="member-list">
          {household.members.map((member) => (
            <div className="member-row" key={member.id}>
              <span className="member-avatar">{initials(member.name)}</span>
              <div className="member-copy">
                <strong>{member.name}</strong>
                <div className="member-tags">
                  {member.allergens.length === 0 && member.diet.length === 0 && member.healthRisks.length === 0 ? (
                    <span className="tag neutral">Không ràng buộc</span>
                  ) : null}
                  {member.allergens.map((allergen) => (
                    <span className="tag danger" key={allergen}>
                      Dị ứng {allergen}
                    </span>
                  ))}
                  {member.diet.map((diet) => (
                    <span className="tag green" key={diet}>
                      {diet}
                    </span>
                  ))}
                  {member.healthRisks.map((risk) => (
                    <span className="tag amber" key={risk}>
                      {risk === 'gout' ? 'Gout' : risk === 'tieu_duong' ? 'Tiểu đường' : risk}
                    </span>
                  ))}
                </div>
              </div>
              <div className="member-actions">
                <button type="button" onClick={() => onEditMember(member)} aria-label={`Sửa ${member.name}`}>
                  <Icon name="edit" size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteMember(member)}
                  aria-label={`Xóa ${member.name}`}
                  className="danger-icon"
                >
                  <Icon name="trash" size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="profile-card allergy-card">
        <div className="profile-card-head">
          <div>
            <h3>Đang bảo vệ</h3>
            <p>ChefGuard loại khỏi gợi ý món trước khi bạn nhìn thấy.</p>
          </div>
          <span className="shield-dot">
            <Icon name="shield" size={17} />
          </span>
        </div>
        <div className="allergy-tags">
          {allergens.length === 0 ? (
            <span className="tag neutral">Chưa khai báo dị ứng</span>
          ) : (
            allergens.map((allergen) => (
              <span className="tag danger" key={allergen}>
                {allergen}
              </span>
            ))
          )}
        </div>
      </section>

    </div>
  )
}
