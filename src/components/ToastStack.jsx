import { createPortal } from 'react-dom'
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react'

const ICONS = {
  success: CheckCircle2,
  warning: AlertTriangle,
  error: AlertTriangle,
  info: Info,
}

export function ToastStack({ toasts }) {
  if (!toasts.length) return null
  return createPortal(
    <div className="toast-stack" aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => {
        const Icon = ICONS[toast.type] || CheckCircle2
        return (
          <div className={`toast toast-${toast.type || 'success'}`} key={toast.id} role="status">
            <Icon size={17} aria-hidden="true" />
            <span>{toast.message}</span>
          </div>
        )
      })}
    </div>,
    document.body,
  )
}
