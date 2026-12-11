import { useState } from 'react'
import { ChevronDown, ChevronRight, FileText } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default function PdfSourceList({ sources = [] }) {
  const [open, setOpen] = useState(false)

  if (!Array.isArray(sources) || sources.length === 0) {
    return null
  }

  return (
    <div className="mt-3 border-t border-border pt-2.5">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
      >
        {open ? (
          <ChevronDown className="size-3.5" />
        ) : (
          <ChevronRight className="size-3.5" />
        )}
        <span>
          Sources ({sources.length})
        </span>
      </Button>

      {open && (
        <ul className="mt-2 space-y-2">
          {sources.map((source) => {
            const key = `${source.pageNumber}-${source.chunkIndex}`
            const formattedScore =
              typeof source.score === 'number'
                ? source.score.toFixed(3)
                : '0.000'

            return (
              <li
                key={key}
                className="rounded-lg border border-border bg-background/70 p-2.5 text-xs"
              >
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                    <FileText className="size-3.5 text-accent" />
                    Page {source.pageNumber}
                  </span>
                  <span className="rounded-full bg-muted px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                    score {formattedScore}
                  </span>
                </div>
                <p className="m-0 leading-relaxed text-muted-foreground">
                  {source.excerpt}
                </p>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
