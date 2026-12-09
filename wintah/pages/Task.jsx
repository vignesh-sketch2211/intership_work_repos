import { useEffect, useState } from 'react'

const API_URL = 'http://localhost:3000/tasks'
const emptyTask = { title: '', description: '', status: 'pending', priority: 'medium' }

export default function Task() {
  const [tasks, setTasks] = useState([])
  const [formData, setFormData] = useState(emptyTask)
  const [editing, setEditing] = useState(false)
  const [editId, setEditId] = useState(null)
  const [error, setError] = useState('')

  async function fetchTasks() {
    try {
      const response = await fetch(`${API_URL}/getTask`)
      const data = await response.json()
      setTasks(data.tasks || data.data || (Array.isArray(data) ? data : []))
      setError('')
    } catch {
      setError('Could not connect to the task server.')
    }
  }

  useEffect(() => { fetchTasks() }, [])

  function resetForm() {
    setFormData(emptyTask)
    setEditing(false)
    setEditId(null)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!formData.title.trim()) return

    try {
      const response = await fetch(editing ? `${API_URL}/update/${editId}` : `${API_URL}/create`, {
        method: editing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })
      if (!response.ok) throw new Error('Request failed')
      await fetchTasks()
      resetForm()
      setError('')
    } catch {
      setError('Could not save the task.')
    }
  }

  function handleEdit(task) {
    setFormData({
      title: task.title || '',
      description: task.description || task.desc || '',
      status: task.status || 'pending',
      priority: task.priority || 'medium',
    })
    setEditId(task._id)
    setEditing(true)
  }

  async function handleDelete(id) {
    try {
      const response = await fetch(`${API_URL}/delete/${id}`, { method: 'DELETE' })
      if (!response.ok) throw new Error('Request failed')
      await fetchTasks()
    } catch {
      setError('Could not delete the task.')
    }
  }

  return (
    <section className="task-page">
      <h1>Task management</h1>
      <div className="task-card">
        <h2>{editing ? 'Edit Task' : 'Create Task'}</h2>
        <form className="task-form" onSubmit={handleSubmit}>
          <label>Task Title<input name="title" value={formData.title} placeholder="test" onChange={(event) => setFormData({ ...formData, title: event.target.value })} /></label>
          <label>Description<textarea name="description" value={formData.description} placeholder="posting task using api" onChange={(event) => setFormData({ ...formData, description: event.target.value })} /></label>
          <label>Priority<select value={formData.priority} onChange={(event) => setFormData({ ...formData, priority: event.target.value })}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label>
          <label>Status<select value={formData.status} onChange={(event) => setFormData({ ...formData, status: event.target.value })}><option value="pending">Pending</option><option value="in-progress">In Progress</option><option value="completed">Completed</option></select></label>
          <div className="task-actions">
            <button className="task-submit" type="submit">{editing ? 'Update Task' : 'Create Task'}</button>
            {editing && <button className="task-cancel" type="button" onClick={resetForm}>Cancel Editing</button>}
          </div>
        </form>
      </div>

      {error && <p className="task-empty" role="alert">{error}</p>}
      <h2 className="task-list-heading">All Task:{tasks.length}</h2>
      <div className="task-list">
        {tasks.map((task) => (
          <article className="task-row" key={task._id}>
            <div className="task-row-main">
              <h3>{task.title}</h3>
              <p>{task.description || task.desc}</p>
              <div className="task-meta"><span>{task.priority}</span><b>{task.status}</b></div>
            </div>
            <div className="task-row-actions">
              <button type="button" aria-label={`Edit ${task.title}`} onClick={() => handleEdit(task)}>✎</button>
              <button type="button" aria-label={`Delete ${task.title}`} onClick={() => handleDelete(task._id)}>×</button>
            </div>
          </article>
        ))}
        {!error && tasks.length === 0 && <p className="task-empty">No tasks yet.</p>}
      </div>
    </section>
  )
}