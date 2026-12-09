import React from 'react'

const NAV_ITEMS = ['Home', 'Task', 'About', 'Service', 'Contact']

export default function Navbar({ activeTab, onNavigate }) {
  return (
    <header className="task-navbar">
      <nav aria-label="Primary navigation">
        {NAV_ITEMS.map((item) => (
          <button
            type="button"
            key={item}
            onClick={() => onNavigate(item)}
            className={activeTab === item ? 'active' : ''}
          >
            {item}
          </button>
        ))}
      </nav>
    </header>
  )
}
