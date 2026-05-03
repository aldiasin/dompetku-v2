import React, { useState, useMemo } from 'react'
import { supabase } from '../lib/supabase'
import { formatRupiah, formatDateShort, getMonthName } from '../lib/format'
import TransactionModal from '../components/TransactionModal.jsx'
import './Transactions.css'

const TYPE_ICON = { income: '↓', expense: '↑', transfer: '⇄' }
const TYPE_COLOR = { income: 'var(--green)', expense: 'var(--red)', transfer: 'var(--accent2)' }

export default function Transactions({ categories, wallets, transactions, refresh, loading }) {
  const [showModal, setShowModal] = useState(false)
  const [filter, setFilter] = useState('all')
  const [catFilter, setCatFilter] = useState('')
  const [walletFilter, setWalletFilter] = useState('')
  const [deleting, setDeleting] = useState(null)

  // Calendar: default to current month/year
  const now = new Date()
  const [selMonth, setSelMonth] = useState(now.getMonth() + 1)
  const [selYear, setSelYear] = useState(now.getFullYear())

  // Build month options from available transactions
  const monthOptions = useMemo(() => {
    const set = new Set()
    transactions.forEach(tx => {
      const d = new Date(tx.date)
      set.add(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`)
    })
    // Also include current month even if empty
    set.add(`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`)
    return [...set].sort((a,b) => b.localeCompare(a)).map(s => {
      const [y, m] = s.split('-')
      return { year: Number(y), month: Number(m), label: getMonthName(Number(m), Number(y)) }
    })
  }, [transactions])

  const filtered = useMemo(() => {
    return transactions.filter(tx => {
      const d = new Date(tx.date)
      if (d.getMonth() + 1 !== selMonth || d.getFullYear() !== selYear) return false
      if (filter !== 'all' && tx.type !== filter) return false
      if (catFilter && tx.category_id !== catFilter) return false
      if (walletFilter && tx.wallet_id !== walletFilter && tx.to_wallet_id !== walletFilter) return false
      return true
    })
  }, [transactions, filter, catFilter, walletFilter, selMonth, selYear])

  const totalIn = filtered.filter(t=>t.type==='income').reduce((s,t)=>s+Number(t.amount),0)
  const totalOut = filtered.filter(t=>t.type==='expense').reduce((s,t)=>s+Number(t.amount),0)
  const totalTransfer = filtered.filter(t=>t.type==='transfer').reduce((s,t)=>s+Number(t.amount),0)

  const grouped = useMemo(() => {
    const g = {}
    filtered.forEach(tx => {
      if (!g[tx.date]) g[tx.date] = []
      g[tx.date].push(tx)
    })
    return Object.entries(g).sort((a,b) => b[0].localeCompare(a[0]))
  }, [filtered])

  const handleDelete = async (id) => {
    setDeleting(id)
    await supabase.from('transactions').delete().eq('id', id)
    setDeleting(null)
    refresh()
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Transaksi</h1>

        {/* Month Picker */}
        <div className="month-picker">
          <button className="mp-arrow" onClick={() => {
            const idx = monthOptions.findIndex(o => o.month===selMonth && o.year===selYear)
            if (idx < monthOptions.length - 1) { setSelMonth(monthOptions[idx+1].month); setSelYear(monthOptions[idx+1].year) }
          }}>‹</button>
          <select className="mp-select" value={`${selYear}-${selMonth}`} onChange={e => {
            const [y,m] = e.target.value.split('-')
            setSelYear(Number(y)); setSelMonth(Number(m))
          }}>
            {monthOptions.map(o => (
              <option key={`${o.year}-${o.month}`} value={`${o.year}-${o.month}`}>{o.label}</option>
            ))}
          </select>
          <button className="mp-arrow" onClick={() => {
            const idx = monthOptions.findIndex(o => o.month===selMonth && o.year===selYear)
            if (idx > 0) { setSelMonth(monthOptions[idx-1].month); setSelYear(monthOptions[idx-1].year) }
          }}>›</button>
        </div>

        {/* Summary pills */}
        <div className="tx-summary-row">
          <div className="tx-sum-item income">
            <span>↓</span> {formatRupiah(totalIn)}
          </div>
          <div className="tx-sum-item expense">
            <span>↑</span> {formatRupiah(totalOut)}
          </div>
          {totalTransfer > 0 && (
            <div className="tx-sum-item transfer">
              <span>⇄</span> {formatRupiah(totalTransfer)}
            </div>
          )}
        </div>

        {/* Filters */}
        <div className="chip-row" style={{marginTop:10}}>
          {[['all','Semua'],['expense','Pengeluaran'],['income','Pemasukan'],['transfer','Transfer']].map(([v,l]) => (
            <button key={v} className={`chip ${filter===v?'active':''}`} onClick={() => setFilter(v)}>{l}</button>
          ))}
        </div>

        {wallets?.length > 0 && (
          <div className="chip-row" style={{marginTop:6}}>
            <button className={`chip ${walletFilter===''?'active':''}`} onClick={() => setWalletFilter('')}>Semua Dompet</button>
            {wallets.map(w => (
              <button key={w.id} className={`chip ${walletFilter===w.id?'active':''}`} onClick={() => setWalletFilter(w.id)}>
                {w.icon} {w.name}
              </button>
            ))}
          </div>
        )}
      </div>

      <div style={{padding:'12px 16px'}}>
        {loading ? <SkeletonList /> : grouped.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🔍</div>
            <p className="empty-state-title">Tidak ada transaksi</p>
            <p className="empty-state-sub">Coba bulan lain atau ubah filter</p>
          </div>
        ) : (
          grouped.map(([date, txs]) => (
            <div key={date} className="tx-group">
              <p className="tx-date-header">{formatDateShort(date)}</p>
              <div className="card" style={{padding:0,overflow:'hidden'}}>
                {txs.map((tx, i) => (
                  <TxRow key={tx.id} tx={tx} last={i===txs.length-1}
                    onDelete={() => handleDelete(tx.id)} deleting={deleting===tx.id}
                    wallets={wallets} />
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      <button className="tx-add-btn" onClick={() => setShowModal(true)}>+ Tambah Transaksi</button>

      {showModal && (
        <TransactionModal
          categories={categories} wallets={wallets || []}
          onClose={() => setShowModal(false)} onSave={refresh}
        />
      )}
    </div>
  )
}

function TxRow({ tx, last, onDelete, deleting, wallets }) {
  const [expanded, setExpanded] = useState(false)
  const isIncome = tx.type === 'income'
  const isTransfer = tx.type === 'transfer'

  const fromWallet = wallets?.find(w => w.id === tx.wallet_id)
  const toWallet = wallets?.find(w => w.id === tx.to_wallet_id)

  return (
    <div>
      <div className="tx-row" style={{borderBottom: expanded||last?'none':'1px solid var(--border)'}}
        onClick={() => setExpanded(e => !e)}>
        <div className="tx-icon" style={{
          background: isTransfer ? 'rgba(168,155,255,0.12)' : isIncome ? 'rgba(52,211,153,0.15)' : 'rgba(248,113,113,0.1)'
        }}>
          {isTransfer ? '⇄' : (tx.categories?.icon || (isIncome ? '💰' : '💸'))}
        </div>
        <div className="tx-info">
          <p className="tx-desc">{tx.description}</p>
          <p className="tx-meta">
            {isTransfer
              ? `${fromWallet?.icon||''} ${fromWallet?.name||'?'} → ${toWallet?.icon||''} ${toWallet?.name||'?'}`
              : `${tx.categories?.name || 'Umum'}${fromWallet ? ` · ${fromWallet.icon} ${fromWallet.name}` : ''}`
            }
          </p>
        </div>
        <div style={{textAlign:'right'}}>
          <p style={{fontWeight:700,fontSize:14,color:TYPE_COLOR[tx.type]}}>
            {isIncome ? '+' : isTransfer ? '' : '-'}{formatRupiah(tx.amount)}
          </p>
          <p style={{fontSize:11,color:'var(--text3)',marginTop:2}}>{expanded?'▲':'▼'}</p>
        </div>
      </div>
      {expanded && (
        <div className="tx-expanded" style={{borderBottom:last?'none':'1px solid var(--border)'}}>
          {tx.note && <p className="tx-note">📝 {tx.note}</p>}
          <button className="btn btn-danger" style={{width:'100%',marginTop:8,padding:'8px'}}
            onClick={onDelete} disabled={deleting}>
            {deleting ? '⏳ Menghapus...' : '🗑 Hapus Transaksi'}
          </button>
        </div>
      )}
    </div>
  )
}

function SkeletonList() {
  return (
    <div style={{display:'flex',flexDirection:'column',gap:8}}>
      {[1,2,3,4,5].map(i => <div key={i} className="skeleton" style={{height:64}} />)}
    </div>
  )
}
