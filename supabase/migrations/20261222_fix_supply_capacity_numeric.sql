-- ====================================================================
-- FIX: Pastikan supply_capacity_ton_month mendukung desimal (kg/kwintal)
-- Jalankan di Supabase SQL Editor jika belum bertipe NUMERIC
-- ====================================================================

ALTER TABLE public.users_profile
  ALTER COLUMN supply_capacity_ton_month TYPE NUMERIC(10, 3)
  USING supply_capacity_ton_month::NUMERIC(10, 3);
