import { Icon, type IconName } from './Icon'

export interface ToastValue {
  id: number
  title: string
  detail?: string
  tone?: 'default' | 'success' | 'warning'
  icon?: IconName
}

interface ToastProps {
  toast: ToastValue
  onClose: () => void
}

export function Toast({ toast, onClose }: ToastProps) {
  return (
    <div className={`toast ${toast.tone ?? 'default'}`} role="status">
      <span className="toast-icon">
        <Icon name={toast.icon ?? (toast.tone === 'warning' ? 'alert' : 'check')} size={17} />
      </span>
      <div>
        <strong>{toast.title}</strong>
        {toast.detail ? <small>{toast.detail}</small> : null}
      </div>
      <button type="button" onClick={onClose} aria-label="Đóng thông báo">
        <Icon name="close" size={14} />
      </button>
    </div>
  )
}
