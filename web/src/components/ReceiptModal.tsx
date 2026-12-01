import { useEffect, useRef, useState } from 'react'
import type { ParsedFood } from '../types'
import { parseReceipt } from '../lib/parse'
import { formatQty } from '../lib/format'
import { describeOcrError, readDocument, type OcrConfig } from '../lib/ocr'
import { Icon } from './Icon'

interface ReceiptModalProps {
  ocr: OcrConfig
  onClose: () => void
  onAdd: (items: ParsedFood[]) => void
}

interface DetectedItem extends ParsedFood {
  selected: boolean
}

export function ReceiptModal({ ocr, onClose, onAdd }: ReceiptModalProps) {
  const [text, setText] = useState('')
  const [items, setItems] = useState<DetectedItem[]>([])
  const [imageUrl, setImageUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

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

  async function readImage(file: File) {
    setError('')
    setStatus('Đang đọc hoá đơn…')
    setBusy(true)
    const preview = URL.createObjectURL(file)
    setImageUrl(preview)

    try {
      const recognized = (await readDocument(file, ocr)).trim()
      if (!recognized) {
        setError('Ảnh này không có chữ đọc được. Thử ảnh rõ hơn hoặc dán nội dung hoá đơn.')
        setStatus('')
        return
      }
      setText(recognized)
      const parsed = parseReceipt(recognized)
      setItems(parsed.map((item) => ({ ...item, selected: true })))
      setStatus(
        parsed.length > 0
          ? `Đã đọc ${parsed.length} món. Kiểm tra lại bên dưới.`
          : 'Đã đọc chữ nhưng chưa tách được món. Sửa lại nội dung bên phải rồi bấm Nhận diện món.',
      )
    } catch (cause) {
      setError(describeOcrError(cause))
      setStatus('')
    } finally {
      setBusy(false)
    }
  }

  function detect() {
    const parsed = parseReceipt(text)
    if (parsed.length === 0) {
      setError('Chưa nhận ra món nào. Mỗi dòng nên có dạng “2 chai sữa tươi”.')
      return
    }
    setError('')
    setItems(parsed.map((item) => ({ ...item, selected: true })))
    setStatus(`Nhận diện ${parsed.length} món từ nội dung đã dán.`)
  }

  function toggle(index: number) {
    setItems((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index ? { ...item, selected: !item.selected } : item,
      ),
    )
  }

  const selected = items.filter((item) => item.selected)

  return (
    <div className="modal-overlay" role="presentation" onMouseDown={onClose}>
      <section
        className="receipt-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="receipt-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="modal-head">
          <div>
            <p className="eyebrow">Nhập nhanh</p>
            <h2 id="receipt-title">Quét hoá đơn</h2>
          </div>
          <button className="modal-close inline" type="button" onClick={onClose} aria-label="Đóng">
            <Icon name="close" size={18} />
          </button>
        </header>

        <div className="modal-body">
          <div className="receipt-grid">
            <div>
              <button
                className={`drop-zone ${imageUrl ? 'has-image' : ''}`}
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={busy}
              >
                {imageUrl ? (
                  <img src={imageUrl} alt="Ảnh hoá đơn đã chọn" />
                ) : (
                  <>
                    <span className="drop-icon">
                      <Icon name="camera" size={24} />
                    </span>
                    <strong>Chọn ảnh hoá đơn</strong>
                    <span>Ảnh hoặc PDF</span>
                  </>
                )}
              </button>
              <input
                ref={inputRef}
                className="sr-only"
                type="file"
                accept="image/*,application/pdf"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (file) void readImage(file)
                }}
              />
              <p className="receipt-status">{status || 'Không lưu ảnh.'}</p>
            </div>

            <div className="receipt-paste">
              <label className="field wide">
                <span>Hoặc dán nội dung</span>
                <textarea
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  rows={6}
                  placeholder={'2 chai sữa tươi\n1 kg thịt ba chỉ\n3 quả trứng gà'}
                />
              </label>
              <button className="secondary-button" type="button" onClick={detect} disabled={busy}>
                <Icon name="scan" size={15} />
                Nhận diện món
              </button>
            </div>
          </div>

          {error ? <p className="form-error">{error}</p> : null}

          {items.length > 0 ? (
            <div className="receipt-results">
              <div className="receipt-results-head">
                <strong>{selected.length} món sẽ thêm</strong>
                <span>Bỏ chọn món không cần.</span>
              </div>
              <div className="receipt-list">
                {items.map((item, index) => (
                  <label
                    className={`receipt-row ${item.selected ? 'selected' : ''}`}
                    key={`${item.name}-${index}`}
                  >
                    <input type="checkbox" checked={item.selected} onChange={() => toggle(index)} />
                    <span className="receipt-copy">
                      <strong>{item.name}</strong>
                      <small>
                        {formatQty(item.qty)} {item.unit} · hạn {item.daysLeft} ngày ·{' '}
                        {item.compartment === 'freezer'
                          ? 'ngăn đông'
                          : item.compartment === 'pantry'
                            ? 'ngoài tủ'
                            : 'ngăn mát'}
                      </small>
                    </span>
                  </label>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        <footer className="modal-footer">
          <span />
          <div className="modal-actions">
            <button className="secondary-button" type="button" onClick={onClose}>
              Huỷ
            </button>
            <button
              className="primary-button"
              type="button"
              disabled={selected.length === 0}
              onClick={() => onAdd(selected)}
            >
              Thêm {selected.length} món
              <Icon name="check" size={15} />
            </button>
          </div>
        </footer>
      </section>
    </div>
  )
}
