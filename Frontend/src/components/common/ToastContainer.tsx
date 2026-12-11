import React, { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useToast, useToastState, Toast } from '../../context/ToastContext'
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react'

const TOAST_STYLES = {
  success: {
    bg: 'bg-[#F0FAF3]',
    border: 'border-[#B7EBC6]',
    textTitle: 'text-[#075B38]',
    textBody: 'text-[#2D4536]',
    icon: <CheckCircle2 className="w-5 h-5 text-[#169C58] shrink-0 mt-0.5" />,
    progressBar: 'bg-[#169C58]',
  },
  error: {
    bg: 'bg-[#FEF2F2]',
    border: 'border-[#FECACA]',
    textTitle: 'text-[#991B1B]',
    textBody: 'text-[#7F1D1D]',
    icon: <AlertCircle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />,
    progressBar: 'bg-[#DC2626]',
  },
  warning: {
    bg: 'bg-[#FFFBEB]',
    border: 'border-[#FDE68A]',
    textTitle: 'text-[#92400E]',
    textBody: 'text-[#78350F]',
    icon: <AlertTriangle className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5" />,
    progressBar: 'bg-[#D97706]',
  },
  info: {
    bg: 'bg-[#EFF6FF]',
    border: 'border-[#BFDBFE]',
    textTitle: 'text-[#1E40AF]',
    textBody: 'text-[#1E3A8A]',
    icon: <Info className="w-5 h-5 text-[#3B82F6] shrink-0 mt-0.5" />,
    progressBar: 'bg-[#3B82F6]',
  },
}

export const ToastContainer: React.FC = () => {
  const toasts = useToastState()
  const { dismiss } = useToast()

  const [host, setHost] = useState<HTMLElement | null>(null)
  useEffect(() => {
    const update = () => setHost(Array.from(document.querySelectorAll<HTMLDialogElement>('dialog:modal')).at(-1) ?? null)
    const observer = new MutationObserver(update)
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['open'] })
    update()
    return () => observer.disconnect()
  }, [])

  if (toasts.length === 0) return null

  return createPortal(
    <div
      aria-live="polite"
      className="fixed top-4 right-4 z-[9999] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-3 sm:px-0"
    >
      {toasts.map((t) => {
        const style = TOAST_STYLES[t.type] || TOAST_STYLES.info
        return (
          <div
            key={t.id}
            role="status"
            className={`pointer-events-auto rounded-2xl border p-4 shadow-xl ${style.bg} ${style.border} flex items-start gap-3 relative overflow-hidden transition-all duration-300 animate-in slide-in-from-top-3`}
          >
            {style.icon}
            <div className="flex-1 min-w-0 pr-2">
              <h4 className={`text-xs font-bold leading-snug ${style.textTitle}`}>
                {t.title}
              </h4>
              {t.message && (
                <p className={`text-[11px] mt-0.5 leading-relaxed ${style.textBody}`}>
                  {t.message}
                </p>
              )}
            </div>
            <button
              onClick={() => dismiss(t.id)}
              className="text-[#8A9D92] hover:text-[#14251B] p-1 rounded-lg cursor-pointer transition-colors"
              aria-label="Dismiss alert"
            >
              <X className="w-3.5 h-3.5" />
            </button>

            {/* Subtle duration progress bar */}
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/5 overflow-hidden">
              <div
                className={`h-full ${style.progressBar} animate-[pulse_1s_infinite]`}
                style={{ width: '100%' }}
              />
            </div>
          </div>
        )
      })}
    </div>,
    host ?? document.body,
  )
}
