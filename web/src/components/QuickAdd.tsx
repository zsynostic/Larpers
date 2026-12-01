import type { FormEvent } from 'react'
import { Icon } from './Icon'

interface QuickAddProps {
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  onVoice: () => void
  onScan: () => void
  listening: boolean
  skipToday: boolean
  onEatOut: () => void
}

const EXAMPLES = ['2 chai sữa tươi', '1 kg thịt ba chỉ', '3 quả trứng gà']

export function QuickAdd({
  value,
  onChange,
  onSubmit,
  onVoice,
  onScan,
  listening,
  skipToday,
  onEatOut,
}: QuickAddProps) {
  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    onSubmit()
  }

  return (
    <section className="quick-add-wrap" aria-label="Nhập nhanh thực phẩm">
      <form className="quick-add" onSubmit={handleSubmit}>
        <button
          className="quick-plus"
          type="submit"
          aria-label="Thêm thực phẩm đang nhập"
          title="Thêm thực phẩm đang nhập"
        >
          <Icon name="plus" size={18} />
        </button>
        <label className="sr-only" htmlFor="quick-add-input">
          Thêm thực phẩm
        </label>
        <input
          id="quick-add-input"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Vừa mua gì? Thử “2 chai sữa tươi”"
          autoComplete="off"
        />
        <div className="quick-examples" aria-label="Ví dụ nhập nhanh">
          {EXAMPLES.map((example) => (
            <button
              className="example-chip"
              key={example}
              type="button"
              onClick={() => onChange(example)}
            >
              {example}
            </button>
          ))}
        </div>
        <button
          className={`quick-icon ${listening ? 'listening' : ''}`}
          type="button"
          onClick={onVoice}
          aria-label={listening ? 'Đang nghe' : 'Nhập bằng giọng nói'}
          title="Nhập bằng giọng nói"
        >
          <Icon name="mic" size={19} />
        </button>
        <button
          className={`eat-out-chip ${skipToday ? 'active' : ''}`}
          type="button"
          onClick={onEatOut}
          aria-pressed={skipToday}
          title="Bỏ qua bữa tối nay, dời kế hoạch sang ngày mai"
        >
          {skipToday ? 'Đã bỏ bữa tối nay' : 'Hôm nay ăn ngoài'}
        </button>
        <button
          className="quick-icon"
          type="button"
          onClick={onScan}
          aria-label="Quét hóa đơn"
          title="Quét hóa đơn"
        >
          <Icon name="scan" size={19} />
        </button>
        <button className="quick-submit" type="submit">
          Thêm thực phẩm
          <Icon name="arrow" size={15} />
        </button>
      </form>
    </section>
  )
}
