import React from 'react'
import './BottomNav.css'

const navItems = [
  { id: 'dashboard',    icon: '⊞', label: 'Dashboard' },
  { id: 'transactions', icon: '↕', label: 'Transaksi' },
  { id: 'budget',       icon: '◎', label: 'Budget' },
  { id: 'wallets',      icon: '👛', label: 'Dompet' },
  { id: 'categories',   icon: '⊛', label: 'Kantong' },
]

export default function BottomNav({ page, setPage }) {
  return (
    <nav className="bottom-nav">
      {navItems.map(item => (
        <button key={item.id}
          className={`nav-item ${page === item.id ? 'active' : ''}`}
          onClick={() => setPage(item.id)}
        >
          <span className="nav-icon">{item.icon}</span>
          <span className="nav-label">{item.label}</span>
          {page === item.id && <span className="nav-dot" />}
        </button>
      ))}
    </nav>
  )
}
