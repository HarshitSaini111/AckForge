import React, { createContext, useContext, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react'

type ToastType = 'success' | 'error' | 'info'

interface Toast {
  id: string
  message: string
  type: ToastType
  subtitle?: string
}

interface ToastContextType {
  toast: (message: string, type?: ToastType, subtitle?: string) => void
}

const ToastContext = createContext<ToastContextType>({
  toast: () => {},
})

export const useToast = () => useContext(ToastContext)

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<Toast[]>([])

  const toast = useCallback((message: string, type: ToastType = 'success', subtitle?: string) => {
    const id = Math.random().toString(36).substring(2, 9)
    setToasts(prev => [...prev, { id, message, type, subtitle }])

    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id))
    }, 3800)
  }, [])

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2.5 max-w-sm pointer-events-none">
        <AnimatePresence>
          {toasts.map(t => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.15 } }}
              className="pointer-events-auto p-4 rounded-md border border-line bg-surface-2 flex items-start gap-3 backdrop-blur-md"
            >
              <div className="mt-0.5 flex-shrink-0">
                {t.type === 'error' ? (
                  <AlertTriangle size={15} className="text-danger" />
                ) : t.type === 'info' ? (
                  <Info size={15} className="text-primary" />
                ) : (
                  <CheckCircle2 size={15} className="text-primary" />
                )}
              </div>
              <div className="flex-1 min-w-0 pr-1">
                <div className="text-[13px] font-normal text-ink leading-snug">{t.message}</div>
                {t.subtitle && (
                  <div className="text-[11px] text-muted mono mt-1 leading-tight">{t.subtitle}</div>
                )}
              </div>
              <button
                onClick={() => removeToast(t.id)}
                className="text-muted hover:text-ink p-0.5 transition-colors"
                aria-label="Close Notification"
              >
                <X size={13} />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}
