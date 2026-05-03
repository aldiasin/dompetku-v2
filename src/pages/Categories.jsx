import React, { useState } from 'react'
import { supabase } from '../lib/supabase'
import { formatRupiah } from '../lib/format'
import './Categories.css'

const ICONS = ['🍚','🚗','💡','🏥','📚','🛍️','🎬','🏦','✈️','🏠','👔','💄','🐾','⚽','🎮','🍕','☕','🌿','🎵','💊','🛠️','🎁','📱','🚿']
const COLORS = ['#6366f1','#f59e0b','#3b82f6','#8b5cf6','#10b981','#06b6d4','#ec4899','#f97316','#14b8a6','#ef4444','#84cc16','#a855f7']

export default function Categories({ categories, refresh, loading }) {
  const [showModal, setShowModal] = useState(false)
  const [editCat, setEditCat] = useState(null)

  const handleDelete = async (id) => {
    if (!confirm('Hapus kategori ini?')) return
    await supabase.from('categories').delete().eq('id', id)
    refresh()
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Kantong</h1>
        <p className="page-sub">Kelola kategori & budget</p>
      </div>

      <div className="section">
        {loading ? (
          <div style={{display:'flex',flexDirection:'column',gap:10}}>
            {[1,2,3].map(i => <div key={i} className="skeleton" style={{height:72}} />)}
          </div>
        ) : categories.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">💼</div>
            <p className="empty-state-title">Belum ada kantong</p>
            <p className="empty-state-sub">Buat kantong pertama kamu</p>
          </div>
        ) : (
          <div style={{display:'flex',flexDirection:'column',gap:8}}>
            {categories.map(cat => {
              const pct = cat.budget_amount > 0 ? (cat.spent_amount / cat.budget_amount) * 100 : 0
              return (
                <div key={cat.id} className="cat-card card">
                  <div className="cat-icon" style={{background: cat.color + '22'}}>
                    <span style={{fontSize:20}}>{cat.icon}</span>
                  </div>
                  <div className="cat-info">
                    <p className="cat-name">{cat.name}</p>
                    <div className="cat-bar-wrap">
                      <div className="cat-bar">
                        <div className="cat-bar-fill" style={{width:`${Math.min(pct,100)}%`, background: cat.color}} />
                      </div>
                    </div>
                    <p className="cat-amounts">
                      <span style={{color:cat.color}}>{formatRupiah(cat.spent_amount)}</span>
                      <span style={{color:'var(--text3)'}}> / {formatRupiah(cat.budget_amount)}</span>
                    </p>
                  </div>
                  <div className="cat-actions">
                    <button className="cat-btn" onClick={() => { setEditCat(cat); setShowModal(true) }}>✏</button>
                    <button className="cat-btn danger" onClick={() => handleDelete(cat.id)}>🗑</button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <button className="cat-add-btn" onClick={() => { setEditCat(null); setShowModal(true) }}>
        + Tambah Kantong
      </button>

      {showModal && (
        <CategoryModal
          cat={editCat}
          onClose={() => setShowModal(false)}
          onSave={refresh}
        />
      )}
    </div>
  )
}

function CategoryModal({ cat, onClose, onSave }) {
  const [name, setName] = useState(cat?.name || '')
  const [icon, setIcon] = useState(cat?.icon || '💰')
  const [color, setColor] = useState(cat?.color || '#6366f1')
  const [budget, setBudget] = useState(cat?.budget_amount?.toString() || '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleSave = async () => {
    if (!name.trim()) { setError('Nama wajib diisi'); return }
    setSaving(true)
    setError('')
    const data = { name: name.trim(), icon, color, budget_amount: Number(budget) || 0 }
    const { error: err } = cat
      ? await supabase.from('categories').update(data).eq('id', cat.id)
      : await supabase.from('categories').insert(data)
    setSaving(false)
    if (err) { setError(err.message); return }
    onSave()
    onClose()
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-handle" />
        <h2 className="modal-title">{cat ? 'Edit Kantong' : 'Tambah Kantong'}</h2>

        <div className="form-group">
          <label className="form-label">NAMA KATEGORI</label>
          <input type="text" placeholder="Contoh: Makanan" value={name} onChange={e => setName(e.target.value)} />
        </div>

        <div className="form-group">
          <label className="form-label">BUDGET (Rp)</label>
          <input type="number" placeholder="0" value={budget} onChange={e => setBudget(e.target.value)} inputMode="numeric" />
        </div>

        <div className="form-group">
          <label className="form-label">IKON</label>
          <div className="icon-grid">
            {ICONS.map(ic => (
              <button
                key={ic}
                className={`icon-btn ${icon === ic ? 'selected' : ''}`}
                onClick={() => setIcon(ic)}
              >
                {ic}
              </button>
            ))}
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">WARNA</label>
          <div className="color-grid">
            {COLORS.map(c => (
              <button
                key={c}
                className={`color-btn ${color === c ? 'selected' : ''}`}
                style={{background: c}}
                onClick={() => setColor(c)}
              >
                {color === c && '✓'}
              </button>
            ))}
          </div>
        </div>

        {error && <p style={{color:'var(--red)',fontSize:13,marginBottom:12}}>⚠ {error}</p>}

        <div style={{display:'flex',gap:10}}>
          <button className="btn btn-ghost" onClick={onClose} style={{flex:1}}>Batal</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving} style={{flex:2}}>
            {saving ? 'Menyimpan...' : (cat ? 'Simpan Perubahan' : '+ Buat Kantong')}
          </button>
        </div>
      </div>
    </div>
  )
}
