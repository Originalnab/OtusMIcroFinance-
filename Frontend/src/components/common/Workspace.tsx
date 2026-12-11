import { useEffect, useId, useRef, useState, type ReactNode } from 'react'

export const primaryAction = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-otus-700 px-4 py-2 text-sm font-semibold text-white hover:bg-otus-800 disabled:opacity-50'
export const secondaryAction = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-border-hairline bg-white px-3 py-2 text-sm font-semibold text-text-main hover:bg-subtle disabled:opacity-50'
export const formControl = 'block min-h-10 w-full rounded-lg border border-border-hairline bg-white px-3 py-2 text-sm text-text-main focus-visible:outline-2 focus-visible:outline-otus-600'
export const tableSurface = 'overflow-x-auto rounded-xl border border-border-hairline bg-white'

export function WorkspaceHeader({ title, caption, children }: { title: string; caption?: string; children?: ReactNode }) {
  return <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border-hairline pb-4 pt-1">
    <div className="min-w-0">
      <h1 className="text-2xl font-semibold leading-tight text-text-main sm:text-3xl">{title}</h1>
      {caption && <p className="mt-1 max-w-2xl text-sm text-text-muted">{caption}</p>}
    </div>
    {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
  </header>
}

export function WorkspaceDialog({ title, onClose, children, busy = false, wide = false, confirmDiscard = false }: {
  title: string; onClose: () => void; children: ReactNode; busy?: boolean; wide?: boolean; confirmDiscard?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const [dirty, setDirty] = useState(false)
  const keepEditing = useRef<HTMLButtonElement>(null)
  const editingFocus = useRef<HTMLElement | null>(null)
  const [discard, setDiscard] = useState(false)
  const resumeEditing = () => {
    setDiscard(false)
    requestAnimationFrame(() => editingFocus.current?.focus())
  }
  useEffect(() => {
    if (discard) keepEditing.current?.focus()
  }, [discard])
  const requestClose = () => {
    if (busy) return
    if (discard) resumeEditing()
    else if (confirmDiscard && dirty) {
      editingFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
      setDiscard(true)
    } else onClose()
  }
  useEffect(() => {
    const dialog = ref.current
    const trigger = document.activeElement
    dialog?.showModal()
    return () => {
      dialog?.close()
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus()
    }
  }, [])
  return <dialog ref={ref} aria-labelledby={titleId} onChangeCapture={() => { if (confirmDiscard) setDirty(true) }}
    onCancel={(event) => { event.preventDefault(); requestClose() }}
    className={`m-auto max-h-[90dvh] w-[calc(100%_-_2rem)] overflow-auto rounded-xl border border-border-hairline bg-white p-0 text-text-main shadow-lg backdrop:bg-black/40 ${wide ? 'max-w-3xl' : 'max-w-xl'}`}>
    <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-border-hairline bg-white px-5 py-3">
      <h2 id={titleId} className="text-lg font-semibold">{title}</h2>
      <button type="button" className={secondaryAction} onClick={requestClose} disabled={busy}>Close</button>
    </header>
    {discard && <section className="space-y-3 border-b border-border-hairline bg-subtle p-4 text-sm">
      <p role="alert" className="font-semibold">Discard unsaved changes?</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" ref={keepEditing} className={secondaryAction} onClick={resumeEditing}>Keep editing</button>
        <button type="button" className={secondaryAction} onClick={onClose}>Discard changes</button>
      </div>
    </section>}
    <div inert={discard}>{children}</div>
  </dialog>
}

export function ConfirmAction({ title, children, label, busy, error, onClose, onConfirm }: {
  title: string; children: ReactNode; label: string; busy: boolean; error?: string; onClose: () => void; onConfirm: () => void
}) {
  return <WorkspaceDialog title={title} busy={busy} onClose={onClose}>
    <div className="space-y-4 p-5 text-sm">
      <div>{children}</div>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <button type="button" className={primaryAction} disabled={busy} onClick={onConfirm}>{busy ? 'Working...' : label}</button>
    </div>
  </WorkspaceDialog>
}
