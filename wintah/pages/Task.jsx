import { useCallback, useEffect, useState } from 'react'
import API from '../src/services/api.js'

const emptyTask = {
  title: '',
  description: '',
  status: 'pending',
  priority: 'medium',
  attachment: null,
}

export default function Task() {
  const [tasks, setTasks] = useState([])
  const [formData, setFormData] = useState(emptyTask)
  const [editing, setEditing] = useState(false)
  const [editId, setEditId] = useState(null)
  const [selectedTask, setSelectedTask] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [statusMessage, setStatusMessage] = useState('')

  const fetchTasks = useCallback(async () => {
    try {
      setLoading(true)
      const response = await API.get('/tasks/getTask')
      const list = response.data?.data || response.data?.tasks || []
      setTasks(Array.isArray(list) ? list : [])
      setError('')
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.response?.data?.msg ||
          'Could not connect to the task server.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    API.get('/tasks/getTask')
      .then((response) => {
        if (!active) return
        const list = response.data?.data || response.data?.tasks || []
        setTasks(Array.isArray(list) ? list : [])
        setError('')
      })
      .catch((err) => {
        if (!active) return
        setError(
          err?.response?.data?.message ||
            err?.response?.data?.msg ||
            'Could not connect to the task server.'
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  function resetForm() {
    setFormData(emptyTask)
    setEditing(false)
    setEditId(null)
  }

  async function handleFileChange(event) {
    const file = event.target.files?.[0]
    if (!file) return

    const body = new FormData()
    body.append('file', file)

    try {
      setUploading(true)
      setError('')
      let response
      try {
        response = await API.post('/api/uploadcloud', body, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
      } catch (cloudErr) {
        if (cloudErr?.response?.status === 503) {
          response = await API.post('/api/upload', body, {
            headers: { 'Content-Type': 'multipart/form-data' },
          })
        } else {
          throw cloudErr
        }
      }

      const uploadedUrl = response.data?.imageUrl || ''
      const uploadedName =
        response.data?.originalName || response.data?.file?.originalName || file.name

      setFormData((prev) => ({
        ...prev,
        attachment: {
          url: uploadedUrl,
          publicId: response.data?.publicId || '',
          originalName: uploadedName,
        },
      }))
      setStatusMessage(`Attached "${uploadedName}"`)
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.response?.data?.msg ||
          'File upload failed (max 2MB; JPEG, PNG, WEBP, GIF, PDF).'
      )
    } finally {
      setUploading(false)
      event.target.value = ''
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!formData.title.trim()) {
      setError('Task title is required.')
      return
    }
    if (saving) return

    try {
      setSaving(true)
      setError('')
      setStatusMessage('')

      const payload = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        status: formData.status,
        priority: formData.priority,
        ...(formData.attachment ? { attachment: formData.attachment } : {}),
      }

      if (editing && editId) {
        await API.put(`/tasks/update/${editId}`, payload)
        setStatusMessage('Task updated successfully.')
      } else {
        await API.post('/tasks/create', payload)
        setStatusMessage('Task created successfully.')
      }

      await fetchTasks()
      resetForm()
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.response?.data?.msg ||
          'Could not save the task.'
      )
    } finally {
      setSaving(false)
    }
  }

  function handleEdit(task) {
    setFormData({
      title: task.title || '',
      description: task.description || task.desc || '',
      status: task.status || 'pending',
      priority: task.priority || 'medium',
      attachment: task.attachment?.originalName ? task.attachment : null,
    })
    setEditId(task._id)
    setEditing(true)
    setStatusMessage('')
  }

  async function handleQuickStatusChange(task, nextStatus) {
    try {
      setError('')
      await API.put(`/tasks/update/${task._id}`, { status: nextStatus })
      await fetchTasks()
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not update task status.')
    }
  }

  async function handleDelete(id) {
    try {
      setError('')
      await API.delete(`/tasks/delete/${id}`)
      if (selectedTask?._id === id) setSelectedTask(null)
      if (editId === id) resetForm()
      setStatusMessage('Task deleted.')
      await fetchTasks()
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not delete the task.')
    }
  }

  return (
    <section className="task-page">
      <h1>Task management</h1>
      <div className="task-card">
        <h2>{editing ? 'Edit Task' : 'Create Task'}</h2>
        <form className="task-form" onSubmit={handleSubmit}>
          <label>
            Task Title
            <input
              name="title"
              value={formData.title}
              placeholder="Enter task title"
              required
              onChange={(event) => setFormData({ ...formData, title: event.target.value })}
            />
          </label>
          <label>
            Description
            <textarea
              name="description"
              value={formData.description}
              placeholder="Describe the task"
              onChange={(event) => setFormData({ ...formData, description: event.target.value })}
            />
          </label>
          <div className="task-select-row">
            <label>
              Priority
              <select
                value={formData.priority}
                onChange={(event) => setFormData({ ...formData, priority: event.target.value })}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </label>
            <label>
              Status
              <select
                value={formData.status}
                onChange={(event) => setFormData({ ...formData, status: event.target.value })}
              >
                <option value="pending">Pending</option>
                <option value="in-progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </label>
          </div>

          <label>
            Attachment (optional, max 2MB image/PDF)
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif,application/pdf"
              onChange={handleFileChange}
              disabled={uploading}
            />
          </label>
          {uploading && <p className="task-hint">Uploading attachment...</p>}
          {formData.attachment?.originalName && (
            <p className="task-hint">
              Attached: <strong>{formData.attachment.originalName}</strong>{' '}
              <button
                type="button"
                className="task-inline-clear"
                onClick={() => setFormData({ ...formData, attachment: null })}
              >
                Remove
              </button>
            </p>
          )}

          <div className="task-actions">
            <button className="task-submit" type="submit" disabled={saving || uploading}>
              {saving ? 'Saving...' : editing ? 'Update Task' : 'Create Task'}
            </button>
            {editing && (
              <button className="task-cancel" type="button" onClick={resetForm}>
                Cancel Editing
              </button>
            )}
          </div>
        </form>
      </div>

      {statusMessage && (
        <p className="task-status-ok" role="status">
          {statusMessage}
        </p>
      )}
      {error && (
        <p className="task-empty" role="alert">
          {error}
        </p>
      )}

      <h2 className="task-list-heading">All Task: {tasks.length}</h2>
      {loading ? (
        <p className="task-empty" role="status">
          Loading tasks...
        </p>
      ) : (
        <div className="task-list">
          {tasks.map((task) => (
            <article className="task-row" key={task._id}>
              <div className="task-row-main">
                <h3>{task.title}</h3>
                <p>{task.description || task.desc || 'No description provided.'}</p>
                <div className="task-meta">
                  <span>Priority: {task.priority}</span>
                  <b>{task.status}</b>
                  {task.attachment?.originalName && (
                    <span>
                      File:{' '}
                      {task.attachment.url ? (
                        <a href={task.attachment.url} target="_blank" rel="noreferrer">
                          {task.attachment.originalName}
                        </a>
                      ) : (
                        task.attachment.originalName
                      )}
                    </span>
                  )}
                </div>
              </div>
              <div className="task-row-actions">
                <select
                  aria-label={`Change status for ${task.title}`}
                  value={task.status}
                  onChange={(event) => handleQuickStatusChange(task, event.target.value)}
                  className="task-status-select"
                >
                  <option value="pending">Pending</option>
                  <option value="in-progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
                <button
                  type="button"
                  aria-label={`Details for ${task.title}`}
                  title="View details"
                  onClick={() => setSelectedTask(task)}
                >
                  ℹ
                </button>
                <button
                  type="button"
                  aria-label={`Edit ${task.title}`}
                  title="Edit"
                  onClick={() => handleEdit(task)}
                >
                  ✎
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${task.title}`}
                  title="Delete"
                  onClick={() => handleDelete(task._id)}
                >
                  ×
                </button>
              </div>
            </article>
          ))}
          {!error && tasks.length === 0 && <p className="task-empty">No tasks yet.</p>}
        </div>
      )}

      {selectedTask && (
        <div className="task-modal-backdrop" onClick={() => setSelectedTask(null)}>
          <div className="task-modal" onClick={(event) => event.stopPropagation()}>
            <h3>{selectedTask.title}</h3>
            <p>{selectedTask.description || selectedTask.desc || 'No description provided.'}</p>
            <div className="task-meta">
              <span>Priority: {selectedTask.priority}</span>
              <b>Status: {selectedTask.status}</b>
            </div>
            {selectedTask.createdAt && (
              <p className="task-hint">
                Created: {new Date(selectedTask.createdAt).toLocaleString()}
              </p>
            )}
            <button type="button" className="task-submit" onClick={() => setSelectedTask(null)}>
              Close
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
