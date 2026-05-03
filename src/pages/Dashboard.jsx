import React, { useState, useMemo } from 'react'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import { formatRupiah, formatShort, formatDateShort, thisMonth, getMonthName } from '../lib/format'
import TransactionModal from '../components/TransactionModal.jsx'
import './Dashboard.css'

export default function Dashboard({ categories, wallets, transactions, refresh, loading, configured, setPage }) {
  const [showModal, setShowModal] = useState(false)
  const { month, year } = thisMonth()

  const monthTx = useMemo(() => transactions.filter(tx => {
    const d = new Date(tx.date)
    return d.getMonth() + 1 === month && d.getFullYear() === year
  }), [transactions, month, year])

  const totalIncome = useMemo(() => monthTx.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0), [monthTx])
  const totalExpense = useMemo(() => monthTx.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0), [monthTx])
  const balance = totalIncome - totalExpense

  const totalBudget = categories.reduce((s, c) => s + Number(c.budget_amount), 0)
  const totalSpent = categories.reduce((s, c) => s + Number(c.spent_amount), 0)
  const budgetUsed = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0

  const pieData = useMemo(() => {
    const byCat = {}
    monthTx.filter(t => t.type === 'expense' && t.category_id).forEach(t => {
      const key = t.category_id
      byCat[key] = (byCat[key] || 0) + Number(t.amount)
    })
    return Object.entries(byCat).map(([catId, amt]) => {
      const cat = categories.find(c => c.id === catId)
      return { name: cat?.name || 'Lainnya', value: amt, color: cat?.color || '#6366f1', icon: cat?.icon || '💰' }
    }).sort((a, b) => b.value - a.value).slice(0, 6)
  }, [monthTx, categories])

  const recent = transactions.slice(0, 5)

  if (loading) return <div className="page"><SkeletonDash /></div>

  return (
    <div className="page">
      {/* Header */}
      <div className="dash-header">
        <div className="dash-greeting">
          <span className="dash-greet-text">Keuangan Rumah Tangga</span>
          <span className="dash-month">{getMonthName(month, year)}</span>
        </div>
        <button className="add-fab-small" onClick={() => setShowModal(true)}>+</button>
      </div>

      {/* Balance Card */}
      <div className="section">
        <div className="balance-card">
          <div className="balance-bg" />
          <p className="balance-label">Saldo Bulan Ini</p>
          <p className={`balance-amount ${balance >= 0 ? 'positive' : 'negative'}`}>
            {formatRupiah(Math.abs(balance))}
            <span className="balance-sign">{balance >= 0 ? '▲' : '▼'}</span>
          </p>
          <div className="balance-row">
            <div className="balance-item income">
              <span className="bi-icon">↓</span>
              <div>
                <p className="bi-label">Pemasukan</p>
                <p className="bi-amount">{formatRupiah(totalIncome)}</p>
              </div>
            </div>
            <div className="balance-divider" />
            <div className="balance-item expense">
              <span className="bi-icon">↑</span>
              <div>
                <p className="bi-label">Pengeluaran</p>
                <p className="bi-amount">{formatRupiah(totalExpense)}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Budget Overview */}
      <div className="section">
        <p className="section-title">Budget Bulan Ini</p>
        <div className="card budget-overview">
          <div className="budget-top">
            <div>
              <p className="budget-ov-used">{formatRupiah(totalSpent)}</p>
              <p className="budget-ov-total">dari {formatRupiah(totalBudget)}</p>
            </div>
            <div className={`budget-pct ${budgetUsed > 90 ? 'danger' : budgetUsed > 70 ? 'warn' : 'ok'}`}>
              {budgetUsed.toFixed(0)}%
            </div>
          </div>
          <div className="progress-bar">
            <div
              className={`progress-fill ${budgetUsed > 90 ? 'danger' : budgetUsed > 70 ? 'warn' : ''}`}
              style={{ width: `${Math.min(budgetUsed, 100)}%` }}
            />
          </div>
          <div className="budget-cats-row">
            {categories.slice(0, 4).map(cat => {
              const pct = cat.budget_amount > 0 ? (cat.spent_amount / cat.budget_amount) * 100 : 0
              return (
                <div key={cat.id} className="budget-cat-mini">
                  <span className="bcm-icon">{cat.icon}</span>
                  <div className="bcm-bar">
                    <div className="bcm-fill" style={{ width: `${Math.min(pct, 100)}%`, background: cat.color }} />
                  </div>
                  <span className="bcm-pct" style={{ color: pct > 90 ? 'var(--red)' : 'var(--text3)' }}>
                    {pct.toFixed(0)}%
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Pie Chart */}
      {pieData.length > 0 && (
        <div className="section">
          <p className="section-title">Pengeluaran Per Kategori</p>
          <div className="card">
            <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
              <div style={{ width: 130, height: 130 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={pieData} dataKey="value" cx="50%" cy="50%" innerRadius={35} outerRadius={58} paddingAngle={3}>
                      {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                    </Pie>
                    <Tooltip formatter={v => formatRupiah(v)} contentStyle={{ background:'var(--card2)', border:'1px solid var(--border)', borderRadius:8, fontSize:12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div style={{ flex: 1, display:'flex', flexDirection:'column', gap:8 }}>
                {pieData.map((d, i) => (
                  <div key={i} style={{ display:'flex', alignItems:'center', gap:8 }}>
                    <span style={{ width:8, height:8, borderRadius:'50%', background:d.color, flexShrink:0 }} />
                    <span style={{ fontSize:12, color:'var(--text2)', flex:1, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{d.icon} {d.name}</span>
                    <span style={{ fontSize:12, fontWeight:600, color:'var(--text)' }}>{formatShort(d.value)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Recent Transactions */}
      <div className="section">
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
          <p className="section-title" style={{marginBottom:0}}>Transaksi Terbaru</p>
          <button onClick={() => setPage('transactions')} style={{ fontSize:12, color:'var(--accent2)', fontWeight:600 }}>Lihat semua →</button>
        </div>
        {recent.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🧾</div>
            <p className="empty-state-title">Belum ada transaksi</p>
            <p className="empty-state-sub">Tap tombol + untuk mulai mencatat</p>
          </div>
        ) : (
          <div className="card" style={{padding:0, overflow:'hidden'}}>
            {recent.map((tx, i) => (
              <TxRow key={tx.id} tx={tx} last={i === recent.length - 1} />
            ))}
          </div>
        )}
      </div>

      {/* FAB */}
      <button className="fab" onClick={() => setShowModal(true)}>+</button>

      {showModal && (
        <TransactionModal
          categories={categories}
          wallets={wallets || []}
          onClose={() => setShowModal(false)}
          onSave={refresh}
        />
      )}
    </div>
  )
}

function TxRow({ tx, last }) {
  const isIncome = tx.type === 'income'
  return (
    <div style={{
      display:'flex', alignItems:'center', gap:12, padding:'14px 16px',
      borderBottom: last ? 'none' : '1px solid var(--border)',
    }}>
      <div style={{
        width:38, height:38, borderRadius:12, flexShrink:0,
        background: isIncome ? 'rgba(52,211,153,0.15)' : 'rgba(248,113,113,0.12)',
        display:'flex', alignItems:'center', justifyContent:'center', fontSize:16
      }}>
        {tx.categories?.icon || (isIncome ? '💰' : '💸')}
      </div>
      <div style={{flex:1, overflow:'hidden'}}>
        <p style={{fontSize:14, fontWeight:600, color:'var(--text)', textOverflow:'ellipsis', overflow:'hidden', whiteSpace:'nowrap'}}>{tx.description}</p>
        <p style={{fontSize:12, color:'var(--text3)'}}>{tx.categories?.name || 'Umum'} · {formatDateShort(tx.date)}</p>
      </div>
      <p style={{fontWeight:700, fontSize:14, color: isIncome ? 'var(--green)' : 'var(--red)', whiteSpace:'nowrap'}}>
        {isIncome ? '+' : '-'}{formatRupiah(tx.amount)}
      </p>
    </div>
  )
}

function SkeletonDash() {
  return (
    <div style={{padding:'52px 16px 0'}}>
      {[1,2,3].map(i => <div key={i} className="skeleton" style={{height:80, marginBottom:12}} />)}
    </div>
  )
}
