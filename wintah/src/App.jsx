import { useEffect, useState } from 'react'
import Navbar from './components/Navbar.jsx'
import Task from '../pages/Task.jsx'
import './App.css'
import './TaskApp.css'
import AIchat from '../pages/AIchat.jsx'
const validTabs = ['Home', 'Task', 'About', 'Service', 'Contact']

function App() {
  const [activeTab, setActiveTab] = useState(() => {
    const tab = window.location.pathname.slice(1)
    return validTabs.find((item) => item.toLowerCase() === tab.toLowerCase()) || 'Task'
  })

  useEffect(() => {
    const handlePopState = () => {
      const tab = window.location.pathname.slice(1)
      setActiveTab(validTabs.find((item) => item.toLowerCase() === tab.toLowerCase()) || 'Task')
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  function navigate(nextTab) {
    setActiveTab(nextTab)
    window.history.pushState({}, '', `/${nextTab.toLowerCase()}`)
  }

  return (
    <div className="task-app-shell">
      <Navbar activeTab={activeTab} onNavigate={navigate} />
      <main className="task-app-main">
        {activeTab === 'Task' ? <Task /> : <section className="placeholder-page"><h1>{activeTab}</h1><p>This page is ready for your content.</p></section>}
      </main>
    </div>
  )
}

export default App
