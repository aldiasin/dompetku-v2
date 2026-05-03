import React, { useState, useMemo } from 'react'
import { supabase } from '../lib/supabase'
import { formatRupiah, thisMonth, getMonthName } from '../lib/format'
import './Budget.css'

export default function Budget({ categories, transactions, refresh, loading }) {
  const [editing, setEditing] = useState(null)
  const [newBudget, setNewBudget] = useState('')
  const [saving, setSaving] = useState(false)
  const { month, year } = thisMonth()

  const monthTx = useMemo(() => transactions.filter(tx => {
    const d = new Date(tx.date)
    return d.getMonth() + 1 === month && d.getFullYear() === year && tx.type === 'expense'
  }), [transactions, month, year])

  const spentByCat = useMemo(() => {
    const m = {}
    monthTx.forEach(tx => {
      if (tx.category_id) m[tx.category_id] = (m[tx.category_id] || 0) + Number(tx.amount)
    })
    return m
  }, [monthTx])

  const totalBudget = categories.reduce((s, c) => s + Number(c.budget_amount), 0)
  const totalSpent = Object.values(spentByCat).reduce((s, v) => s + v, 0)

  const handleSaveBudget = async (catId) => {
    if (!newBudget || Number(newBudget) < 0) return
    setSaving(true)
    await supabase.from('categories').update({ budget_amount: Number(newBudget) }).eq('id', catId)
    setSaving(false)
    setEditing(null)
    setNewBudget('')
    refresh()
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Budget</h1>
        <p className="page-sub">{getMonthName(month, year)}</p>
      </div>

      {/* Summary */}
      <div className="section">
        <div className="budget-summary-card">
          <div className="bsc-item">
            <p className="bsc-label">Total Budget</p>
            <p className="bsc-amount">{formatRupiah(totalBudget)}</p>
          </div>
          <div className="bsc-divider" />
          <div className="bsc-item">
            <p className="bsc-label">Terpakai</p>
            <p className="bsc-amount" style={{color:'var(--red)'}}>{formatRupiah(totalSpent)}</p>
          </div>
          <div className="bsc-divider" />
          <div className="bsc-item">
            <p className="bsc-label">Sisa</p>
            <p className="bsc-amount" style={{color:'var(--green)'}}>{formatRupiah(Math.max(totalBudget - totalSpent, 0))}</p>
          </div>
        </div>
      </div>

      {/* Category Budgets */}
      <div className="section">
        <p className="section-title">Kantong Budget</p>
        {loading ? (
          <div style={{display:'flex',flexDirection:'column',gap:10}}>
            {[1,2,3].map(i => <div key={i} className="skeleton" style={{height:100}} />)}
          </div>
        ) : categories.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">💼</div>
            <p className="empty-state-title">Belum ada kategori</p>
            <p className="empty-state-sub">Buat kategori di tab Kantong</p>
          </div>
        ) : (
          <div style={{display:'flex',flexDirection:'column',gap:10}}>
            {categories.map(cat => {
              const spent = spentByCat[cat.id] || 0
              const budget = Number(cat.budget_amount)
              const pct = budget > 0 ? (spent / budget) * 100 : 0
              const remaining = budget - spent
              const isOver = pct > 100
              const isEditing = editing === cat.id

              return (
                <div key={cat.id} className="card budget-cat-card">
                  <div className="bcc-top">
                    <div style={{display:'flex',alignItems:'center',gap:10}}>
                      <div className="bcc-icon" style={{background: cat.color + '22'}}>
                        <span style={{fontSize:18}}>{cat.icon}</span>
                      </div>
                      <div>
                        <p className="bcc-name">{cat.name}</p>
                        <p className="bcc-spent">
                          {formatRupiah(spent)}
                          <span style={{color:'var(--text3)'}}> / {formatRupiah(budget)}</span>
                        </p>
                      </div>
                    </div>
                    <div style={{textAlign:'right'}}>
                      <p className={`bcc-pct ${isOver ? 'over' : pct > 80 ? 'warn' : 'ok'}`}>
                        {pct.toFixed(0)}%
                      </p>
                      <button
                        className="bcc-edit-btn"
                        onClick={() => { setEditing(isEditing ? null : cat.id); setNewBudget(budget.toString()) }}
                      >
                        {isEditing ? 'Batal' : '✏ Edit'}
                      </button>
                    </div>
                  </div>

                  <div className="bcc-bar-wrap">
                    <div className="bcc-bar">
                      <div
                        className="bcc-bar-fill"
                        style={{
                          width: `${Math.min(pct, 100)}%`,
                          background: isOver ? 'var(--red)' : pct > 80 ? 'var(--yellow)' : cat.color
                        }}
                      />
                    </div>
                  </div>

                  {isOver ? (
                    <p className="bcc-warning">⚠ Melebihi budget {formatRupiah(Math.abs(remaining))}</p>
                  ) : (
                    <p className="bcc-remaining">Sisa {formatRupiah(remaining)}</p>
                  )}

                  {isEditing && (
                    <div className="bcc-edit-form">
                      <input
                        type="number"
                        placeholder="Budget baru (Rp)"
                        value={newBudget}
                        onChange={e => setNewBudget(e.target.value)}
                        inputMode="numeric"
                      />
                      <button
                        className="btn btn-primary"
                        style={{width:'100%',marginTop:8}}
                        onClick={() => handleSaveBudget(cat.id)}
                        disabled={saving}
                      >
                        {saving ? 'Menyimpan...' : 'Simpan Budget'}
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
