import React, { useState, useEffect, useCallback } from 'react'
import { supabase } from './lib/supabase'
import Dashboard from './pages/Dashboard.jsx'
import Transactions from './pages/Transactions.jsx'
import Budget from './pages/Budget.jsx'
import Wallets from './pages/Wallets.jsx'
import Categories from './pages/Categories.jsx'
import BottomNav from './components/BottomNav.jsx'
import SetupBanner from './components/SetupBanner.jsx'
import PinLock, { isPinSet, isUnlocked } from './components/PinLock.jsx'
import './App.css'

const isConfigured = () => {
  const url = import.meta.env.VITE_SUPABASE_URL
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY
  return url && url !== 'https://placeholder.supabase.co' && key && key !== 'placeholder'
}

export default function App() {
  const [page, setPage] = useState('dashboard')
  const [categories, setCategories] = useState([])
  const [transactions, setTransactions] = useState([])
  const [wallets, setWallets] = useState([])
  const [loading, setLoading] = useState(true)
  const [configured] = useState(isConfigured)
  const [unlocked, setUnlocked] = useState(isUnlocked())
  const [pinMode, setPinMode] = useState(isPinSet() ? 'unlock' : 'setup')

  const fetchAll = useCallback(async () => {
    if (!configured) { setLoading(false); return }
    try {
      const [catRes, txRes, walRes] = await Promise.all([
        supabase.from('categories').select('*').order('name'),
        supabase.from('transactions')
          .select('*, categories(name,icon,color)')
          .order('date', { ascending: false })
          .order('created_at', { ascending: false })
          .limit(500),
        supabase.from('wallets').select('*').order('name'),
      ])
      if (catRes.data) setCategories(catRes.data)
      if (txRes.data) setTransactions(txRes.data)
      if (walRes.data) setWallets(walRes.data)
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }, [configured])

  useEffect(() => { if (unlocked || !isPinSet()) fetchAll() }, [fetchAll, unlocked])

  if (!unlocked) {
    return (
      <PinLock
        mode={pinMode}
        onSuccess={() => { setUnlocked(true); fetchAll() }}
      />
    )
  }

  const sharedProps = { categories, transactions, wallets, refresh: fetchAll, loading, configured, setPage }
  const pages = { dashboard: Dashboard, transactions: Transactions, budget: Budget, wallets: Wallets, categories: Categories }
  const PageComponent = pages[page] || Dashboard

  return (
    <div className="app">
      {!configured && <SetupBanner />}
      <PageComponent {...sharedProps} />
      <BottomNav page={page} setPage={setPage} />
    </div>
  )
}
