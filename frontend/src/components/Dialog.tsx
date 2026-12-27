import { useEffect, useRef, type ReactNode } from 'react'

/** A modal dialog. The browser keeps focus inside it, and Escape closes it. */
export function Dialog({
  title,
  onClose,
  side = false,
  children,
}: {
  title: string
  onClose: () => void
  side?: boolean
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    const opener = document.activeElement as HTMLElement | null
    if (dialog && !dialog.open) {
      dialog.showModal()
      // showModal focuses the first control. A field can ask for focus instead.
      dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus()
    }
    return () => {
      dialog?.close()
      opener?.focus()
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      className={`bg-white p-6 text-ink backdrop:bg-ink/40 ${
        side
          ? 'mr-0 ml-auto h-full max-h-none w-[440px] overflow-y-auto rounded-l-2xl'
          : 'm-auto w-[440px] rounded-2xl'
      }`}
    >
      <h2 className="mb-4 text-xl">{title}</h2>
      {children}
    </dialog>
  )
}
