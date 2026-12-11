import { useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { FileText, Loader2, Send, Trash2, Upload } from 'lucide-react'
import API from '../src/services/api'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import PdfSourceList from '@/components/PdfSourceList.jsx'

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024

function getDocId(doc) {
  return doc?.documentId || doc?._id || ''
}

export default function PdfChat() {
  const [documents, setDocuments] = useState([])
  const [activeDocId, setActiveDocId] = useState('')
  const [loadingDocs, setLoadingDocs] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [asking, setAsking] = useState(false)
  const [deletingId, setDeletingId] = useState('')
  const [question, setQuestion] = useState('')
  const [topK, setTopK] = useState(5)
  const [threadsByDoc, setThreadsByDoc] = useState({})
  const [uploadError, setUploadError] = useState('')
  const [chatError, setChatError] = useState('')
  const fileInputRef = useRef(null)

  useEffect(() => {
    let active = true

    API.get('/pdfs')
      .then((res) => {
        if (!active) return
        const docs = Array.isArray(res.data?.documents) ? res.data.documents : []
        setDocuments(docs)
        if (docs.length > 0) {
          setActiveDocId((prev) => prev || getDocId(docs[0]))
        }
      })
      .catch((err) => {
        if (!active) return
        setUploadError(
          err?.response?.data?.message || 'Failed to load uploaded PDFs.'
        )
      })
      .finally(() => {
        if (active) setLoadingDocs(false)
      })

    return () => {
      active = false
    }
  }, [])

  const activeDoc = documents.find((doc) => getDocId(doc) === activeDocId) || null
  const activeThread = activeDocId ? threadsByDoc[activeDocId] || [] : []
  const isBusy = uploading || asking

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setUploadError('')

    const isPdf =
      file.type === 'application/pdf' ||
      file.name.toLowerCase().endsWith('.pdf')

    if (!isPdf) {
      setUploadError('Only .pdf files are supported.')
      return
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setUploadError('PDF file size must be 10MB or less.')
      return
    }

    const formData = new FormData()
    formData.append('file', file)

    try {
      setUploading(true)
      const res = await API.post('/pdfs/upload', formData, { timeout: 120000 })
      const created = res.data?.document
      if (created) {
        const createdId = getDocId(created)
        setDocuments((prev) => [
          { ...created, _id: createdId, status: 'ready', createdAt: new Date().toISOString() },
          ...prev.filter((item) => getDocId(item) !== createdId),
        ])
        setActiveDocId(createdId)
        setChatError('')
      }
    } catch (err) {
      setUploadError(
        err?.response?.data?.message || 'Failed to upload and index PDF.'
      )
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async (event, docId) => {
    event.stopPropagation()
    if (!docId || deletingId || isBusy) return

    try {
      setDeletingId(docId)
      setUploadError('')
      await API.delete(`/pdfs/${docId}`)

      setDocuments((prev) => {
        const remaining = prev.filter((doc) => getDocId(doc) !== docId)
        if (activeDocId === docId) {
          setActiveDocId(remaining.length > 0 ? getDocId(remaining[0]) : '')
        }
        return remaining
      })

      setThreadsByDoc((prev) => {
        const next = { ...prev }
        delete next[docId]
        return next
      })
    } catch (err) {
      setUploadError(
        err?.response?.data?.message || 'Failed to delete PDF document.'
      )
    } finally {
      setDeletingId('')
    }
  }

  const handleAsk = async (event) => {
    event.preventDefault()
    const cleanQuestion = question.trim()
    if (!cleanQuestion || !activeDocId || isBusy) return

    const targetDocId = activeDocId

    try {
      setAsking(true)
      setChatError('')

      const res = await API.post(`/pdfs/${targetDocId}/ask`, {
        question: cleanQuestion,
        topK,
      })

      const entry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        question: cleanQuestion,
        answer: res.data?.answer || '',
        sources: Array.isArray(res.data?.sources) ? res.data.sources : [],
      }

      setThreadsByDoc((prev) => ({
        ...prev,
        [targetDocId]: [...(prev[targetDocId] || []), entry],
      }))
      setQuestion('')
    } catch (err) {
      setChatError(
        err?.response?.data?.message || 'Failed to get an answer for this PDF.'
      )
    } finally {
      setAsking(false)
    }
  }

  return (
    <section className="border-t border-border pt-7">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">
            <span /> PDF ChatBox
          </p>
          <h1 className="m-0 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Ask questions against your <em>PDFs.</em>
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Upload a text-based PDF (max 10MB). Answers are grounded strictly in
            retrieved page chunks with citations.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,application/pdf"
            onChange={handleFileUpload}
            disabled={isBusy}
            className="hidden"
          />
          <Button
            type="button"
            disabled={isBusy}
            onClick={() => fileInputRef.current?.click()}
            className="h-9 gap-2 rounded-full px-4"
          >
            {uploading ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Indexing PDF...
              </>
            ) : (
              <>
                <Upload className="size-4" />
                Upload PDF
              </>
            )}
          </Button>
        </div>
      </div>

      {uploadError && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {uploadError}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <aside className="rounded-2xl border border-border bg-card p-4 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="m-0 text-sm font-semibold text-foreground">
              Your PDFs
            </h2>
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
              {documents.length}
            </span>
          </div>

          {loadingDocs ? (
            <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              Loading documents...
            </div>
          ) : documents.length === 0 ? (
            <p className="py-6 text-sm text-muted-foreground">
              No PDFs uploaded yet. Upload a document to start chatting.
            </p>
          ) : (
            <ul className="m-0 list-none space-y-2 p-0">
              {documents.map((doc) => {
                const docId = getDocId(doc)
                const isSelected = docId === activeDocId
                const isDeleting = deletingId === docId

                return (
                  <li key={docId}>
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        setActiveDocId(docId)
                        setChatError('')
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          setActiveDocId(docId)
                          setChatError('')
                        }
                      }}
                      className={`group flex cursor-pointer items-start justify-between gap-2 rounded-xl border p-3 transition-colors ${
                        isSelected
                          ? 'border-accent bg-accent/5'
                          : 'border-border bg-background/50 hover:bg-muted/60'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <FileText
                            className={`size-4 shrink-0 ${
                              isSelected ? 'text-accent' : 'text-muted-foreground'
                            }`}
                          />
                          <p className="m-0 truncate text-sm font-medium text-foreground">
                            {doc.filename}
                          </p>
                        </div>
                        <p className="mt-1 mb-0 text-xs text-muted-foreground">
                          {doc.pageCount} {doc.pageCount === 1 ? 'page' : 'pages'} ·{' '}
                          {doc.chunkCount} chunks
                        </p>
                      </div>

                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label={`Delete ${doc.filename}`}
                        disabled={isDeleting || isBusy}
                        onClick={(e) => handleDelete(e, docId)}
                        className="shrink-0 text-muted-foreground hover:text-destructive"
                      >
                        {isDeleting ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="size-3.5" />
                        )}
                      </Button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </aside>

        <div className="flex flex-col rounded-2xl border border-border bg-card p-5 shadow-xs">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
            <div>
              <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Active Document
              </span>
              <h2 className="m-0 mt-0.5 text-base font-semibold text-foreground">
                {activeDoc ? activeDoc.filename : 'Select or upload a PDF'}
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <Label htmlFor="topk-select" className="text-xs text-muted-foreground">
                Top K chunks
              </Label>
              <select
                id="topk-select"
                value={topK}
                disabled={isBusy}
                onChange={(e) => setTopK(Number(e.target.value))}
                className="h-8 rounded-lg border border-input bg-background px-2 text-xs text-foreground outline-none focus-visible:border-ring"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mb-4 min-h-[260px] flex-1 space-y-4 overflow-y-auto">
            {!activeDoc ? (
              <div className="flex h-full min-h-[220px] items-center justify-center rounded-xl border border-dashed border-border bg-background/40 p-6 text-center text-sm text-muted-foreground">
                Upload a PDF or select one from the list on the left to ask questions.
              </div>
            ) : activeThread.length === 0 && !asking ? (
              <div className="flex h-full min-h-[220px] items-center justify-center rounded-xl border border-dashed border-border bg-background/40 p-6 text-center text-sm text-muted-foreground">
                Ask anything about &ldquo;{activeDoc.filename}&rdquo; below.
              </div>
            ) : (
              activeThread.map((item) => (
                <article
                  key={item.id}
                  className="space-y-3 rounded-xl border border-border bg-background/60 p-4"
                >
                  <div className="rounded-lg bg-primary px-3.5 py-2.5 text-sm text-primary-foreground">
                    {item.question}
                  </div>
                  <div className="ai-markdown text-sm text-foreground">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {item.answer}
                    </ReactMarkdown>
                  </div>
                  <PdfSourceList sources={item.sources} />
                </article>
              ))
            )}

            {asking && (
              <div className="flex items-center gap-2 rounded-xl border border-border bg-background/60 px-4 py-3 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin text-accent" />
                Searching relevant PDF chunks and generating answer...
              </div>
            )}
          </div>

          {chatError && (
            <p className="mb-3 text-sm text-destructive" role="alert">
              {chatError}
            </p>
          )}

          <form onSubmit={handleAsk} className="space-y-2.5">
            <Textarea
              rows={3}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              disabled={isBusy || !activeDocId}
              placeholder={
                activeDoc
                  ? `Ask a question about ${activeDoc.filename}...`
                  : 'Select or upload a PDF first...'
              }
            />
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-muted-foreground">
                {uploading
                  ? 'Uploading & indexing PDF...'
                  : asking
                    ? 'Generating grounded answer...'
                    : 'Answers cite retrieved PDF pages'}
              </span>
              <Button
                type="submit"
                disabled={isBusy || !activeDocId || !question.trim()}
                className="h-9 gap-1.5 rounded-full px-4"
              >
                {asking ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Asking...
                  </>
                ) : (
                  <>
                    <Send className="size-4" />
                    Ask PDF
                  </>
                )}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </section>
  )
}
