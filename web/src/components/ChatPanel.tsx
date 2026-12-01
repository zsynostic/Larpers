import { useEffect, useRef, useState } from 'react'
import type { ChatAction, ChatMessage } from '../types'
import { Icon } from './Icon'

interface ChatPanelProps {
  open: boolean
  messages: ChatMessage[]
  onClose: () => void
  onSend: (text: string) => void
  onAction: (action: ChatAction) => void
}

const QUICK_ASKS = ['Trong tủ còn gì?', 'Tối nay nấu món gì?', 'Tôi cần mua gì?']

export function ChatPanel({ open, messages, onClose, onSend, onAction }: ChatPanelProps) {
  const [value, setValue] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!scrollRef.current) return
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight
  }, [messages, open])

  useEffect(() => {
    if (!open) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onClose, open])

  function submit(event: React.FormEvent) {
    event.preventDefault()
    const text = value.trim()
    if (!text) return
    onSend(text)
    setValue('')
  }

  return (
    <aside
      className={`chat-panel ${open ? 'open' : ''}`}
      aria-label="Trò chuyện với ChefGuard"
      aria-hidden={!open}
    >
      <header className="chat-head">
        <div className="chat-title">
          <span className="chat-mark">✳</span>
          <div>
            <strong>Hỏi ChefGuard</strong>
            <small>Đọc tủ, gợi ý món, nhắc mua</small>
          </div>
        </div>
        <button className="chat-close" type="button" onClick={onClose} aria-label="Đóng trò chuyện">
          <Icon name="close" size={18} />
        </button>
      </header>

      <div className="chat-messages" ref={scrollRef} aria-live="polite">
        {messages.map((message) => (
          <div className={`chat-message ${message.role}`} key={message.id}>
            {message.role === 'assistant' ? <span className="chat-avatar">✳</span> : null}
            <div className="bubble-wrap">
              <div className="bubble">{message.text}</div>
              {message.actions && message.actions.length > 0 ? (
                <div className="chat-actions">
                  {message.actions.map((action) => (
                    <button
                      type="button"
                      className="chat-action"
                      key={`${message.id}-${action.label}`}
                      onClick={() => onAction(action)}
                    >
                      {action.label}
                      <Icon name="arrow" size={12} />
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        ))}

        {messages.length <= 1 ? (
          <div className="quick-asks">
            {QUICK_ASKS.map((ask) => (
              <button key={ask} type="button" className="quick-ask" onClick={() => onSend(ask)}>
                {ask}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <form className="chat-compose" onSubmit={submit}>
        <input
          value={value}
          onChange={(event) => setValue(event.target.value)}
          aria-label="Tin nhắn"
          placeholder="Hỏi về tủ lạnh hoặc bữa ăn…"
        />
        <button className="chat-send" type="submit" aria-label="Gửi">
          <Icon name="send" size={16} />
        </button>
      </form>
    </aside>
  )
}
