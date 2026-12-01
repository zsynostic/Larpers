import { useEffect, useRef, useState } from 'react'
import type { Settings } from '../types'
import { Icon } from './Icon'

interface SettingsDrawerProps {
  settings: Settings
  onUpdate: (next: Settings) => void
  onExport: () => void
  onImport: (file: File) => void
  onReset: () => void
}

const URGENT_OPTIONS = [1, 2, 3, 5]
const MEAL_OPTIONS = [1, 2, 3, 5]

const OCR_PROVIDERS: Array<{ id: Settings['ocrProvider']; label: string; note: string }> = [
  {
    id: 'veryfi',
    label: 'Veryfi',
    note: 'Chính xác nhất, tách sẵn từng món.',
  },
  {
    id: 'ocrspace',
    label: 'OCR.space',
    note: 'Miễn phí, không cần đăng nhập.',
  },
]

export function SettingsDrawer({
  settings,
  onUpdate,
  onExport,
  onImport,
  onReset,
}: SettingsDrawerProps) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [showKeys, setShowKeys] = useState(false)
  const [veryfiReady, setVeryfiReady] = useState<boolean | null>(null)

  useEffect(() => {
    let alive = true
    void fetch('/api/ocr-status')
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (alive) setVeryfiReady(Boolean(data?.veryfi))
      })
      .catch(() => {
        if (alive) setVeryfiReady(false)
      })
    return () => {
      alive = false
    }
  }, [])

  function patch(next: Partial<Settings>) {
    onUpdate({ ...settings, ...next })
  }

  return (
    <div className="settings-drawer">
      <section className="settings-card">
        <div className="settings-card-head">
          <h3>Gợi ý món</h3>
          <p>Áp dụng cho mọi lần gợi ý món.</p>
        </div>

        <div className="settings-row">
          <div>
            <strong>Số bữa mỗi lần gợi ý</strong>
            <small>Ít bữa thì ưu tiên món sát hạn.</small>
          </div>
          <div className="segmented small">
            {MEAL_OPTIONS.map((value) => (
              <button
                key={value}
                type="button"
                className={settings.planMeals === value ? 'selected' : ''}
                onClick={() => patch({ planMeals: value })}
              >
                {value}
              </button>
            ))}
          </div>
        </div>

        <div className="settings-row">
          <div>
            <strong>Ngưỡng “dùng trước”</strong>
            <small>Món còn dưới mức này vào dải ưu tiên.</small>
          </div>
          <div className="segmented small">
            {URGENT_OPTIONS.map((value) => (
              <button
                key={value}
                type="button"
                className={settings.urgentDays === value ? 'selected' : ''}
                onClick={() => patch({ urgentDays: value })}
              >
                {value} ngày
              </button>
            ))}
          </div>
        </div>

        <div className="settings-row">
          <div>
            <strong>Cách xếp hạng món</strong>
            <small>Monte Carlo tính thiệt hại kỳ vọng; cách cũ chỉ xét hạn gần.</small>
          </div>
          <div className="segmented small">
            <button
              type="button"
              className={settings.algorithm !== 'greedy' ? 'selected' : ''}
              onClick={() => patch({ algorithm: 'monte' })}
            >
              Monte Carlo
            </button>
            <button
              type="button"
              className={settings.algorithm === 'greedy' ? 'selected' : ''}
              onClick={() => patch({ algorithm: 'greedy' })}
            >
              Cách cũ
            </button>
          </div>
        </div>

        <div className="settings-row">
          <div>
            <strong>Người ăn chay</strong>
            <small>Ăn chung cả nhà hay ăn món riêng.</small>
          </div>
          <div className="segmented small">
            <button
              type="button"
              className={settings.vegetarianMode !== 'separate' ? 'selected' : ''}
              onClick={() => patch({ vegetarianMode: 'family' })}
            >
              Ăn chung
            </button>
            <button
              type="button"
              className={settings.vegetarianMode === 'separate' ? 'selected' : ''}
              onClick={() => patch({ vegetarianMode: 'separate' })}
            >
              Ăn riêng
            </button>
          </div>
        </div>

        <label className="switch-row">
          <span>
            <strong>Chỉ gợi ý món nấu được ngay</strong>
            <small>Bỏ món phải đi chợ thêm.</small>
          </span>
          <input
            type="checkbox"
            className="switch"
            checked={settings.onlyCookable}
            onChange={(event) => patch({ onlyCookable: event.target.checked })}
          />
        </label>
      </section>

      <section className="settings-card">
        <div className="settings-card-head">
          <h3>Cảnh báo hạn dùng</h3>
          <p>Chỉ đổi cách tính hạn.</p>
        </div>

        <label className="switch-row">
          <span>
            <strong>Tính khí ethylene</strong>
            <small>Chuối, táo gần rau củ làm rau nhanh hỏng.</small>
          </span>
          <input
            type="checkbox"
            className="switch"
            checked={settings.ethylene}
            onChange={(event) => patch({ ethylene: event.target.checked })}
          />
        </label>
      </section>

      <section className="settings-card">
        <div className="settings-card-head">
          <h3>Đọc hoá đơn</h3>
          <p>Chụp hoá đơn, ChefGuard tự điền món.</p>
        </div>

        <div className="provider-list">
          {OCR_PROVIDERS.map((provider) => (
            <button
              key={provider.id}
              type="button"
              className={`provider-option ${settings.ocrProvider === provider.id ? 'selected' : ''}`}
              onClick={() => patch({ ocrProvider: provider.id })}
            >
              <span className="provider-radio" aria-hidden="true" />
              <span>
                <strong>{provider.label}</strong>
                <small>{provider.note}</small>
              </span>
              {provider.id === 'veryfi' ? (
                <span className={`provider-badge ${veryfiReady ? 'ok' : 'off'}`}>
                  {veryfiReady === null ? '…' : veryfiReady ? 'Sẵn sàng' : 'Chưa nối'}
                </span>
              ) : null}
            </button>
          ))}
        </div>

        {settings.ocrProvider === 'ocrspace' ? (
          <div className="settings-field">
            <label className="field wide">
              <span>Key riêng (không bắt buộc)</span>
              <input
                type={showKeys ? 'text' : 'password'}
                value={settings.ocrSpaceKey ?? ''}
                placeholder="Để trống vẫn dùng được"
                onChange={(event) => patch({ ocrSpaceKey: event.target.value })}
              />
            </label>
            <button className="inline-key-link" type="button" onClick={() => setShowKeys((v) => !v)}>
              {showKeys ? 'Ẩn khoá' : 'Hiện khoá'}
            </button>
            <p className="settings-hint">
              Key miễn phí giúp đọc nhanh hơn và không chạm giới hạn dùng chung.
            </p>
          </div>
        ) : null}
      </section>

      <section className="settings-card">
        <div className="settings-card-head">
          <h3>Dữ liệu</h3>
          <p>Lưu trên máy bạn.</p>
        </div>

        <div className="settings-actions">
          <button className="secondary-button" type="button" onClick={onExport}>
            <Icon name="book" size={15} />
            Xuất tệp JSON
          </button>
          <button className="secondary-button" type="button" onClick={() => fileRef.current?.click()}>
            <Icon name="refresh" size={15} />
            Nhập từ tệp
          </button>
          <input
            ref={fileRef}
            className="sr-only"
            type="file"
            accept="application/json"
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) onImport(file)
              event.target.value = ''
            }}
          />
        </div>

        <button className="settings-danger" type="button" onClick={onReset}>
          <Icon name="trash" size={15} />
          Xoá toàn bộ dữ liệu và đặt lại
        </button>
      </section>
    </div>
  )
}
