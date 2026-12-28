import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'

const ToastContext = createContext<(message: string) => void>(() => {})

/** A short message at the bottom of the screen, used when a save fails. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState('')
  const show = useCallback((text: string) => {
    setMessage(text)
    window.setTimeout(() => setMessage(''), 6000)
  }, [])
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div role="status" className="fixed right-6 bottom-6 z-50">
        {message && (
          <p className="rounded-xl bg-ink px-5 py-3 font-semibold text-white shadow-lg">
            {message}
          </p>
        )}
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)
