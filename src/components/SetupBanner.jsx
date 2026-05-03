import React, { useState } from 'react'

export default function SetupBanner() {
  const [open, setOpen] = useState(true)
  if (!open) return null
  return (
    <div style={{
      background: 'linear-gradient(90deg, rgba(124,106,247,0.2), rgba(251,191,36,0.1))',
      borderBottom: '1px solid rgba(124,106,247,0.3)',
      padding: '10px 16px',
      fontSize: '12px',
      color: '#c4bfff',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 8,
      position: 'sticky',
      top: 0,
      zIndex: 200,
    }}>
      <span>⚡ Hubungkan Supabase — tambahkan <code style={{background:'rgba(255,255,255,0.1)',padding:'1px 5px',borderRadius:4}}>VITE_SUPABASE_URL</code> & <code style={{background:'rgba(255,255,255,0.1)',padding:'1px 5px',borderRadius:4}}>VITE_SUPABASE_ANON_KEY</code> ke <code style={{background:'rgba(255,255,255,0.1)',padding:'1px 5px',borderRadius:4}}>.env</code></span>
      <button onClick={() => setOpen(false)} style={{color:'#9896a8',fontSize:16,flexShrink:0}}>✕</button>
    </div>
  )
}
