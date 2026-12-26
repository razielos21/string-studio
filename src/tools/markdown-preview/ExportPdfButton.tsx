import { useEffect, useRef, useState } from 'react'
import { FileDown } from 'lucide-react'
import { Button } from '../../components/ui/Button'

interface ExportPdfButtonProps {
  isPending: boolean
  onExport: () => void
}

/** Export button that says which print destination to pick, since a page can't preselect it. */
export function ExportPdfButton({ isPending, onExport }: ExportPdfButtonProps) {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const continueRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (open) continueRef.current?.focus()
  }, [open])

  const handleContinue = () => {
    setOpen(false)
    onExport()
  }

  return (
    <div
      className="relative"
      // Focus sits inside the note while it's open, so losing it means the user clicked elsewhere —
      // including into the preview iframe, whose clicks never reach this document.
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || !open) return
        setOpen(false)
        triggerRef.current?.focus()
      }}
    >
      <Button
        ref={triggerRef}
        variant="ghost"
        size="md"
        onClick={() => setOpen((v) => !v)}
        disabled={isPending}
        aria-haspopup="dialog"
        aria-expanded={open}
        title="Export to PDF"
        style={{ color: '#f43f5e' }}
      >
        <FileDown size={14} />
        {isPending ? 'Preparing…' : 'Export PDF'}
      </Button>

      {open && (
        <div
          role="dialog"
          aria-label="Export to PDF"
          aria-describedby="export-pdf-hint"
          tabIndex={-1}
          className="absolute top-full right-0 mt-1 z-20 w-64 p-3 rounded-md outline-none origin-top-right animate-pop-in"
          style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
        >
          <p id="export-pdf-hint" className="text-xs leading-relaxed mb-2.5" style={{ color: 'var(--text-secondary)' }}>
            In the print dialog, set the destination to{' '}
            <strong style={{ color: 'var(--text-primary)' }}>Save as PDF</strong>, not Microsoft Print to PDF,
            so text stays selectable.
          </p>
          <Button ref={continueRef} size="sm" variant="accent" onClick={handleContinue}>
            Continue
          </Button>
        </div>
      )}
    </div>
  )
}
