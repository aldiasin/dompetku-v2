-- ============================================
-- TAMBAHAN SCHEMA: Dompet & Transfer
-- Jalankan di Supabase SQL Editor
-- ============================================

-- 1. Tabel Dompet
CREATE TABLE IF NOT EXISTS wallets (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'cash', -- cash, debit, credit, virtual, investment, receivable, debt
  icon TEXT NOT NULL DEFAULT '💵',
  color TEXT NOT NULL DEFAULT '#10b981',
  balance DECIMAL(15,2) NOT NULL DEFAULT 0,
  initial_balance DECIMAL(15,2) NOT NULL DEFAULT 0,
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Tambah kolom wallet ke transaksi
ALTER TABLE transactions
  ADD COLUMN IF NOT EXISTS wallet_id UUID REFERENCES wallets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS to_wallet_id UUID REFERENCES wallets(id) ON DELETE SET NULL;

-- Update type constraint untuk include 'transfer'
ALTER TABLE transactions DROP CONSTRAINT IF EXISTS transactions_type_check;
ALTER TABLE transactions ADD CONSTRAINT transactions_type_check
  CHECK (type IN ('income', 'expense', 'transfer'));

-- 3. Function: Update wallet balance saat ada transaksi
CREATE OR REPLACE FUNCTION update_wallet_balance()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.type = 'income' AND NEW.wallet_id IS NOT NULL THEN
    UPDATE wallets SET balance = balance + NEW.amount, updated_at = NOW() WHERE id = NEW.wallet_id;

  ELSIF NEW.type = 'expense' AND NEW.wallet_id IS NOT NULL THEN
    UPDATE wallets SET balance = balance - NEW.amount, updated_at = NOW() WHERE id = NEW.wallet_id;

  ELSIF NEW.type = 'transfer' THEN
    IF NEW.wallet_id IS NOT NULL THEN
      UPDATE wallets SET balance = balance - NEW.amount, updated_at = NOW() WHERE id = NEW.wallet_id;
    END IF;
    IF NEW.to_wallet_id IS NOT NULL THEN
      UPDATE wallets SET balance = balance + NEW.amount, updated_at = NOW() WHERE id = NEW.to_wallet_id;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 4. Function: Revert wallet balance saat transaksi dihapus
CREATE OR REPLACE FUNCTION revert_wallet_balance()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.type = 'income' AND OLD.wallet_id IS NOT NULL THEN
    UPDATE wallets SET balance = balance - OLD.amount, updated_at = NOW() WHERE id = OLD.wallet_id;

  ELSIF OLD.type = 'expense' AND OLD.wallet_id IS NOT NULL THEN
    UPDATE wallets SET balance = balance + OLD.amount, updated_at = NOW() WHERE id = OLD.wallet_id;

  ELSIF OLD.type = 'transfer' THEN
    IF OLD.wallet_id IS NOT NULL THEN
      UPDATE wallets SET balance = balance + OLD.amount, updated_at = NOW() WHERE id = OLD.wallet_id;
    END IF;
    IF OLD.to_wallet_id IS NOT NULL THEN
      UPDATE wallets SET balance = balance - OLD.amount, updated_at = NOW() WHERE id = OLD.to_wallet_id;
    END IF;
  END IF;

  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

-- 5. Triggers wallet
DROP TRIGGER IF EXISTS trg_update_wallet ON transactions;
CREATE TRIGGER trg_update_wallet
  AFTER INSERT ON transactions
  FOR EACH ROW EXECUTE FUNCTION update_wallet_balance();

DROP TRIGGER IF EXISTS trg_revert_wallet ON transactions;
CREATE TRIGGER trg_revert_wallet
  AFTER DELETE ON transactions
  FOR EACH ROW EXECUTE FUNCTION revert_wallet_balance();

-- 6. RLS Policies untuk wallets
ALTER TABLE wallets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "allow_all_wallets" ON wallets
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- 7. Seed data dompet awal
INSERT INTO wallets (name, type, icon, color, balance, initial_balance) VALUES
  ('Tunai', 'cash', '💵', '#10b981', 0, 0),
  ('Kartu Debit', 'debit', '💳', '#3b82f6', 0, 0),
  ('Kartu Kredit', 'credit', '💎', '#8b5cf6', 0, 0),
  ('Akun Virtual', 'virtual', '📱', '#f59e0b', 0, 0)
ON CONFLICT DO NOTHING;
