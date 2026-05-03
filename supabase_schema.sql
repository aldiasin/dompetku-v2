-- ============================================
-- RUMAH TANGGA FINANCE APP - SUPABASE SCHEMA
-- ============================================
-- Jalankan SQL ini di Supabase SQL Editor

-- 1. Tabel Kategori (Kantong)
CREATE TABLE IF NOT EXISTS categories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT '💰',
  color TEXT NOT NULL DEFAULT '#6366f1',
  budget_amount DECIMAL(15,2) NOT NULL DEFAULT 0,
  spent_amount DECIMAL(15,2) NOT NULL DEFAULT 0,
  period TEXT NOT NULL DEFAULT 'monthly', -- monthly / weekly
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Tabel Transaksi
CREATE TABLE IF NOT EXISTS transactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  amount DECIMAL(15,2) NOT NULL,
  description TEXT NOT NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Tabel Budget Bulanan (reset per bulan)
CREATE TABLE IF NOT EXISTS monthly_budgets (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  category_id UUID REFERENCES categories(id) ON DELETE CASCADE,
  month INTEGER NOT NULL, -- 1-12
  year INTEGER NOT NULL,
  budget_amount DECIMAL(15,2) NOT NULL DEFAULT 0,
  spent_amount DECIMAL(15,2) NOT NULL DEFAULT 0,
  UNIQUE(category_id, month, year)
);

-- 4. Function: Update spent_amount otomatis ketika ada transaksi baru
CREATE OR REPLACE FUNCTION update_category_spent()
RETURNS TRIGGER AS $$
DECLARE
  tx_month INTEGER;
  tx_year INTEGER;
BEGIN
  tx_month := EXTRACT(MONTH FROM NEW.date);
  tx_year := EXTRACT(YEAR FROM NEW.date);

  IF NEW.type = 'expense' AND NEW.category_id IS NOT NULL THEN
    -- Update categories.spent_amount
    UPDATE categories
    SET spent_amount = spent_amount + NEW.amount,
        updated_at = NOW()
    WHERE id = NEW.category_id;

    -- Upsert monthly_budgets
    INSERT INTO monthly_budgets (category_id, month, year, budget_amount, spent_amount)
    VALUES (
      NEW.category_id,
      tx_month,
      tx_year,
      (SELECT budget_amount FROM categories WHERE id = NEW.category_id),
      NEW.amount
    )
    ON CONFLICT (category_id, month, year)
    DO UPDATE SET spent_amount = monthly_budgets.spent_amount + NEW.amount;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 5. Function: Kurangi spent_amount ketika transaksi dihapus
CREATE OR REPLACE FUNCTION revert_category_spent()
RETURNS TRIGGER AS $$
DECLARE
  tx_month INTEGER;
  tx_year INTEGER;
BEGIN
  tx_month := EXTRACT(MONTH FROM OLD.date);
  tx_year := EXTRACT(YEAR FROM OLD.date);

  IF OLD.type = 'expense' AND OLD.category_id IS NOT NULL THEN
    UPDATE categories
    SET spent_amount = GREATEST(spent_amount - OLD.amount, 0),
        updated_at = NOW()
    WHERE id = OLD.category_id;

    UPDATE monthly_budgets
    SET spent_amount = GREATEST(spent_amount - OLD.amount, 0)
    WHERE category_id = OLD.category_id
      AND month = tx_month
      AND year = tx_year;
  END IF;

  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

-- 6. Triggers
DROP TRIGGER IF EXISTS trg_update_spent ON transactions;
CREATE TRIGGER trg_update_spent
  AFTER INSERT ON transactions
  FOR EACH ROW EXECUTE FUNCTION update_category_spent();

DROP TRIGGER IF EXISTS trg_revert_spent ON transactions;
CREATE TRIGGER trg_revert_spent
  AFTER DELETE ON transactions
  FOR EACH ROW EXECUTE FUNCTION revert_category_spent();

-- 7. Enable Row Level Security (opsional - aktifkan jika multi-user)
-- ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE monthly_budgets ENABLE ROW LEVEL SECURITY;

-- 8. Seed data kategori awal
INSERT INTO categories (name, icon, color, budget_amount) VALUES
  ('Makanan & Minuman', '🍚', '#f59e0b', 2000000),
  ('Transportasi', '🚗', '#3b82f6', 500000),
  ('Tagihan & Utilitas', '💡', '#8b5cf6', 800000),
  ('Kesehatan', '🏥', '#10b981', 500000),
  ('Pendidikan', '📚', '#06b6d4', 300000),
  ('Belanja', '🛍️', '#ec4899', 1000000),
  ('Hiburan', '🎬', '#f97316', 400000),
  ('Tabungan', '🏦', '#14b8a6', 1000000)
ON CONFLICT DO NOTHING;
