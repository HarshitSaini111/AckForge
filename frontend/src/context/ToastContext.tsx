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
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
        <AnimatePresence>
          {toasts.map(t => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92, transition: { duration: 0.15 } }}
              className="pointer-events-auto p-3.5 rounded-xl border flex items-start gap-3 shadow-2xl backdrop-blur-xl"
              style={{
                background: 'rgba(17, 17, 17, 0.94)',
                borderColor: t.type === 'error' ? 'rgba(255, 107, 107, 0.4)' : t.type === 'info' ? 'rgba(0, 240, 255, 0.4)' : 'rgba(92, 201, 139, 0.4)',
                boxShadow: '0 20px 40px rgba(0,0,0,0.8), 0 0 15px rgba(255,255,255,0.03)',
              }}
            >
              <div className="mt-0.5 flex-shrink-0">
                {t.type === 'error' ? (
                  <AlertTriangle size={16} className="text-[#ff6b6b]" />
                ) : t.type === 'info' ? (
                  <Info size={16} className="text-[#00f0ff]" />
                ) : (
                  <CheckCircle2 size={16} className="text-[#5cc98b]" />
                )}
              </div>
              <div className="flex-1 min-w-0 pr-1">
                <div className="text-xs font-semibold text-[#ededed] leading-snug">{t.message}</div>
                {t.subtitle && (
                  <div className="text-[11px] text-[#a1a1a1] mono mt-0.5 leading-tight">{t.subtitle}</div>
                )}
              </div>
              <button
                onClick={() => removeToast(t.id)}
                className="text-[#6e6e6e] hover:text-[#ededed] p-0.5 transition-colors"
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
