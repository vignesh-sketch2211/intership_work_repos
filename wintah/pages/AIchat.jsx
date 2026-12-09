import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import API from '../src/services/api.js'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'

export default function AIchat() {
  const [prompt, setPrompt] = useState('')
  const [answer, setAnswer] = useState('')
  const [chatHistory, setChatHistory] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (event) => {
    event.preventDefault()
    const cleanPrompt = prompt.trim()
    if (!cleanPrompt) {
      setError('Please enter a prompt before submitting.')
      return
    }
    if (loading) return

    try {
      setLoading(true)
      setError('')
      const response = await API.post('/ai/ask', { prompt: cleanPrompt })
      const reply = response.data?.answer || response.data?.response || ''
      setAnswer(reply)
      setChatHistory((prev) => [
        ...prev,
        { id: Date.now(), prompt: cleanPrompt, answer: reply },
      ])
      setPrompt('')
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          'Failed to get AI response. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="ai-page">
      <div className="inner-hero ai-hero">
        <p className="eyebrow">
          <span /> AI Assistant
        </p>
        <h1>
          Ask anything, <em>instantly.</em>
        </h1>
        <p>Powered by your backend OpenRouter gateway with rate limiting and markdown formatting.</p>
      </div>

      <form className="ai-form" onSubmit={handleSubmit}>
        <Textarea
          rows={4}
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          placeholder="Ask for task breakdowns, summaries, or technical help..."
          disabled={loading}
          maxLength={2000}
        />
        <div className="ai-form-footer">
          <span>{prompt.length}/2000</span>
          <Button type="submit" disabled={loading || !prompt.trim()}>
            {loading ? 'Thinking...' : 'Ask AI'}
          </Button>
        </div>
      </form>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {answer && (
        <article className="ai-response-card">
          <h2>Latest AI Response</h2>
          <div className="ai-markdown">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{answer}</ReactMarkdown>
          </div>
        </article>
      )}

      {chatHistory.length > 1 && (
        <div className="ai-history">
          <h3>Previous prompts</h3>
          {chatHistory
            .slice(0, -1)
            .reverse()
            .map((entry) => (
              <article className="ai-history-item" key={entry.id}>
                <p className="ai-history-prompt">You: {entry.prompt}</p>
                <div className="ai-markdown">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{entry.answer}</ReactMarkdown>
                </div>
              </article>
            ))}
        </div>
      )}
    </section>
  )
}
