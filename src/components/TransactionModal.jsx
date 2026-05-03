import React, { useState } from 'react'
import { supabase } from '../lib/supabase'
import { today } from '../lib/format'
import './TransactionModal.css'

export default function TransactionModal({ categories, wallets, onClose, onSave }) {
  const [type, setType] = useState('expense')
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [walletId, setWalletId] = useState(wallets?.[0]?.id || '')
  const [toWalletId, setToWalletId] = useState('')
  const [date, setDate] = useState(today())
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleSave = async () => {
    if (!amount || Number(amount) <= 0) { setError('Jumlah harus lebih dari 0'); return }
    if (!description.trim() && type !== 'transfer') { setError('Deskripsi wajib diisi'); return }
    if (type === 'transfer') {
      if (!walletId) { setError('Pilih dompet asal'); return }
      if (!toWalletId) { setError('Pilih dompet tujuan'); return }
      if (walletId === toWalletId) { setError('Dompet asal dan tujuan tidak boleh sama'); return }
    }
    setSaving(true)
    setError('')
    const payload = {
      type,
      amount: Number(amount),
      description: type === 'transfer'
        ? `Transfer: ${wallets.find(w=>w.id===walletId)?.name} → ${wallets.find(w=>w.id===toWalletId)?.name}`
        : description.trim(),
      category_id: type === 'expense' && categoryId ? categoryId : null,
      wallet_id: walletId || null,
      to_wallet_id: type === 'transfer' ? (toWalletId || null) : null,
      date,
      note: note.trim() || null,
    }
    const { error: err } = await supabase.from('transactions').insert(payload)
    setSaving(false)
    if (err) { setError(err.message); return }
    onSave(); onClose()
  }

  const typeConfig = {
    expense: { label: 'Pengeluaran', color: 'var(--red)', icon: '↑' },
    income:  { label: 'Pemasukan',  color: 'var(--green)', icon: '↓' },
    transfer:{ label: 'Transfer',   color: 'var(--accent2)', icon: '⇄' },
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-handle" />
        <h2 className="modal-title">Tambah Transaksi</h2>

        <div className="form-group">
          <div className="type-tabs">
            {Object.entries(typeConfig).map(([k, v]) => (
              <button
                key={k}
                className={`type-tab ${type === k ? 'active' : ''}`}
                style={type === k ? { borderColor: v.color, color: v.color, background: v.color + '18' } : {}}
                onClick={() => setType(k)}
              >
                <span>{v.icon}</span> {v.label}
              </button>
            ))}
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">JUMLAH (Rp)</label>
          <input
            type="number" placeholder="0" value={amount}
            onChange={e => setAmount(e.target.value)}
            min="0" inputMode="numeric"
            style={{ fontSize: 20, fontWeight: 700, color: typeConfig[type].color }}
          />
        </div>

        {type !== 'transfer' && (
          <div className="form-group">
            <label className="form-label">DESKRIPSI</label>
            <input type="text" placeholder="Contoh: Belanja sayur"
              value={description} onChange={e => setDescription(e.target.value)} />
          </div>
        )}

        {type === 'transfer' ? (
          <div className="transfer-row">
            <div className="form-group" style={{flex:1}}>
              <label className="form-label">DARI DOMPET</label>
              <select value={walletId} onChange={e => setWalletId(e.target.value)}>
                <option value="">Pilih...</option>
                {wallets.map(w => <option key={w.id} value={w.id}>{w.icon} {w.name}</option>)}
              </select>
            </div>
            <div className="transfer-arrow">→</div>
            <div className="form-group" style={{flex:1}}>
              <label className="form-label">KE DOMPET</label>
              <select value={toWalletId} onChange={e => setToWalletId(e.target.value)}>
                <option value="">Pilih...</option>
                {wallets.filter(w => w.id !== walletId).map(w => (
                  <option key={w.id} value={w.id}>{w.icon} {w.name}</option>
                ))}
              </select>
            </div>
          </div>
        ) : (
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">DOMPET</label>
              <select value={walletId} onChange={e => setWalletId(e.target.value)}>
                <option value="">Tanpa dompet</option>
                {wallets.map(w => <option key={w.id} value={w.id}>{w.icon} {w.name}</option>)}
              </select>
            </div>
            {type === 'expense' && (
              <div className="form-group">
                <label className="form-label">KATEGORI</label>
                <select value={categoryId} onChange={e => setCategoryId(e.target.value)}>
                  <option value="">Tanpa kategori</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
                </select>
              </div>
            )}
          </div>
        )}

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">TANGGAL</label>
            <input type="date" value={date} onChange={e => setDate(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">CATATAN</label>
            <input type="text" placeholder="Opsional..." value={note} onChange={e => setNote(e.target.value)} />
          </div>
        </div>

        {error && <p style={{color:'var(--red)',fontSize:13,marginBottom:12}}>⚠ {error}</p>}

        <div style={{display:'flex',gap:10,marginTop:4}}>
          <button className="btn btn-ghost" onClick={onClose} style={{flex:1}}>Batal</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving} style={{flex:2}}>
            {saving ? 'Menyimpan...' : '+ Simpan'}
          </button>
        </div>
      </div>
    </div>
  )
}
