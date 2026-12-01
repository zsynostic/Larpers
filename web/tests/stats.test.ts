import { describe, expect, it } from 'vitest'
import { localDayKey } from '../src/lib/format'

describe('local day key', () => {
  it('uses the local calendar day, not UTC', () => {
    // 28/11/2026 10:00 giờ máy. Ở UTC+7 đây là 03:00 cùng ngày theo UTC,
    // nhưng nửa đêm giờ máy lại là 17:00 ngày 27 theo UTC.
    const morning = new Date(2026, 10, 28, 10, 0, 0)
    expect(localDayKey(morning)).toBe('2026-11-28')
  })

  it('matches the key of an entry logged the same day', () => {
    const loggedAt = new Date(2026, 10, 28, 10, 9, 35)
    const dayStart = new Date(2026, 10, 28, 0, 0, 0)
    expect(localDayKey(dayStart)).toBe(localDayKey(loggedAt))
  })

  it('keeps midnight in the same day as the rest of that day', () => {
    const midnight = new Date(2026, 10, 28, 0, 0, 0)
    const lateNight = new Date(2026, 10, 28, 23, 59, 59)
    expect(localDayKey(midnight)).toBe('2026-11-28')
    expect(localDayKey(lateNight)).toBe('2026-11-28')
  })
})
