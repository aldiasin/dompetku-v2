import React, { useState } from 'react'
import { supabase } from '../lib/supabase'
import { formatRupiah } from '../lib/format'
import './Wallets.css'

const WALLET_TYPES = [
  { value: 'cash', label: 'Tunai', icon: '💵' },
  { value: 'debit', label: 'Kartu Debit', icon: '💳' },
  { value: 'credit', label: 'Kartu Kredit', icon: '💎' },
  { value: 'virtual', label: 'Akun Virtual', icon: '📱' },
  { value: 'investment', label: 'Investasi', icon: '📈' },
  { value: 'receivable', label: 'Piutang', icon: '🤝' },
  { value: 'debt', label: 'Hutang', icon: '📋' },
]

const COLORS = ['#10b981','#3b82f6','#8b5cf6','#f59e0b','#ec4899','#06b6d4','#f97316','#14b8a6','#ef4444','#84cc16','#6366f1','#a855f7']

export default function Wallets({ wallets, refresh, loading }) {
  const [showModal, setShowModal] = useState(false)
  const [editWallet, setEditWallet] = useState(null)

  const totalAsset = wallets
    .filter(w => !['credit','debt'].includes(w.type))
    .reduce((s, w) => s + Number(w.balance), 0)
  const totalDebt = wallets
    .filter(w => ['credit','debt'].includes(w.type))
    .reduce((s, w) => s + Number(w.balance), 0)
  const netWorth = totalAsset - Math.abs(totalDebt)

  const handleDelete = async (id) => {
    if (!confirm('Hapus dompet ini? Transaksi terkait tidak akan terhapus.')) return
    await supabase.from('wallets').delete().eq('id', id)
    refresh()
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Dompet</h1>
        <p className="page-sub">Kelola semua sumber keuangan</p>
      </div>

      {/* Net Worth Card */}
      <div className="section">
        <div className="networth-card">
          <p className="nw-label">Total Kekayaan Bersih</p>
          <p className={`nw-amount ${netWorth >= 0 ? 'pos' : 'neg'}`}>{formatRupiah(netWorth)}</p>
          <div className="nw-row">
            <div className="nw-item">
              <span className="nw-dot green" />
              <div>
                <p className="nw-sub">Aset</p>
                <p className="nw-val">{formatRupiah(totalAsset)}</p>
              </div>
            </div>
            <div className="nw-item">
              <span className="nw-dot red" />
              <div>
                <p className="nw-sub">Hutang/Kredit</p>
                <p className="nw-val">{formatRupiah(Math.abs(totalDebt))}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Group by type */}
      {['cash','debit','credit','virtual','investment','receivable','debt'].map(type => {
        const wList = wallets.filter(w => w.type === type)
        if (wList.length === 0) return null
        const typeInfo = WALLET_TYPES.find(t => t.value === type)
        return (
          <div className="section" key={type}>
            <p className="section-title">{typeInfo.icon} {typeInfo.label}</p>
            <div style={{display:'flex',flexDirection:'column',gap:8}}>
              {wList.map(w => (
                <div key={w.id} className="card wallet-card">
                  <div className="wc-left">
                    <div className="wc-icon" style={{background: w.color + '22'}}>
                      <span style={{fontSize:20}}>{w.icon}</span>
                    </div>
                    <div>
                      <p className="wc-name">{w.name}</p>
                      {w.note && <p className="wc-note">{w.note}</p>}
                    </div>
                  </div>
                  <div className="wc-right">
                    <p className={`wc-balance ${Number(w.balance) < 0 ? 'neg' : ''}`} style={{color: w.color}}>
                      {formatRupiah(w.balance)}
                    </p>
                    <div className="wc-actions">
                      <button className="cat-btn" onClick={() => { setEditWallet(w); setShowModal(true) }}>✏</button>
                      <button className="cat-btn danger" onClick={() => handleDelete(w.id)}>🗑</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      })}

      {wallets.length === 0 && !loading && (
        <div className="empty-state">
          <div className="empty-state-icon">👛</div>
          <p className="empty-state-title">Belum ada dompet</p>
          <p className="empty-state-sub">Tambah dompet pertama kamu</p>
        </div>
      )}

      <button className="cat-add-btn" onClick={() => { setEditWallet(null); setShowModal(true) }}>
        + Tambah Dompet
      </button>

      {showModal && (
        <WalletModal
          wallet={editWallet}
          onClose={() => setShowModal(false)}
          onSave={refresh}
        />
      )}
    </div>
  )
}

function WalletModal({ wallet, onClose, onSave }) {
  const typeInfo = WALLET_TYPES.find(t => t.value === wallet?.type) || WALLET_TYPES[0]
  const [name, setName] = useState(wallet?.name || '')
  const [type, setType] = useState(wallet?.type || 'cash')
  const [icon, setIcon] = useState(wallet?.icon || typeInfo.icon)
  const [color, setColor] = useState(wallet?.color || '#10b981')
  const [balance, setBalance] = useState(wallet?.initial_balance?.toString() || '0')
  const [note, setNote] = useState(wallet?.note || '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleTypeChange = (t) => {
    setType(t)
    const info = WALLET_TYPES.find(x => x.value === t)
    if (info) setIcon(info.icon)
  }

  const handleSave = async () => {
    if (!name.trim()) { setError('Nama wajib diisi'); return }
    setSaving(true)
    setError('')
    const data = {
      name: name.trim(), type, icon, color,
      initial_balance: Number(balance) || 0,
      balance: wallet ? wallet.balance : (Number(balance) || 0),
      note: note.trim() || null,
    }
    const { error: err } = wallet
      ? await supabase.from('wallets').update({ name: data.name, type: data.type, icon: data.icon, color: data.color, note: data.note }).eq('id', wallet.id)
      : await supabase.from('wallets').insert(data)
    setSaving(false)
    if (err) { setError(err.message); return }
    onSave(); onClose()
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-handle" />
        <h2 className="modal-title">{wallet ? 'Edit Dompet' : 'Tambah Dompet'}</h2>

        <div className="form-group">
          <label className="form-label">TIPE DOMPET</label>
          <div className="wallet-type-grid">
            {WALLET_TYPES.map(t => (
              <button
                key={t.value}
                className={`wallet-type-btn ${type === t.value ? 'selected' : ''}`}
                onClick={() => handleTypeChange(t.value)}
              >
                <span style={{fontSize:18}}>{t.icon}</span>
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">NAMA</label>
          <input type="text" placeholder="Nama dompet" value={name} onChange={e => setName(e.target.value)} />
        </div>

        {!wallet && (
          <div className="form-group">
            <label className="form-label">SALDO AWAL (Rp)</label>
            <input type="number" placeholder="0" value={balance} onChange={e => setBalance(e.target.value)} inputMode="numeric" />
          </div>
        )}

        <div className="form-group">
          <label className="form-label">CATATAN</label>
          <input type="text" placeholder="Contoh: BCA, BNI, OVO..." value={note} onChange={e => setNote(e.target.value)} />
        </div>

        <div className="form-group">
          <label className="form-label">WARNA</label>
          <div className="color-grid">
            {COLORS.map(c => (
              <button key={c} className={`color-btn ${color === c ? 'selected' : ''}`}
                style={{background:c}} onClick={() => setColor(c)}>
                {color === c && '✓'}
              </button>
            ))}
          </div>
        </div>

        {error && <p style={{color:'var(--red)',fontSize:13,marginBottom:12}}>⚠ {error}</p>}

        <div style={{display:'flex',gap:10}}>
          <button className="btn btn-ghost" onClick={onClose} style={{flex:1}}>Batal</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving} style={{flex:2}}>
            {saving ? 'Menyimpan...' : (wallet ? 'Simpan' : '+ Buat Dompet')}
          </button>
        </div>
      </div>
    </div>
  )
}
