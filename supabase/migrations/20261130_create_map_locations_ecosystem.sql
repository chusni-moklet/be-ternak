-- ====================================================================
-- MIGRATION: Peta Ekosistem Rantai Pasok Ayam Petelur Terpadu (Hulu ke Hilir)
-- Tabel: public.map_locations & Enums
-- ====================================================================

-- 1. Buat tipe enum untuk kategori lokasi peta (jika belum ada)
DO $$ BEGIN
  CREATE TYPE map_location_type AS ENUM (
    'feed_store',
    'local_feed_potential',
    'egg_producer',
    'egg_distributor'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- 2. Buat tipe enum untuk privasi/biosecurity lokasi (jika belum ada)
DO $$ BEGIN
  CREATE TYPE location_precision_mode AS ENUM (
    'exact',       -- Titik koordinat presisi (toko/gudang depan)
    'radius_area'  -- Lingkaran radius 1-2 km (untuk biosecurity kandang)
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- 3. Tabel utama lokasi peta ekosistem terpadu
CREATE TABLE IF NOT EXISTS public.map_locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  location_type map_location_type NOT NULL,
  precision_mode location_precision_mode DEFAULT 'exact',
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  radius_meters INTEGER DEFAULT 1500,
  address_summary TEXT NOT NULL,
  district TEXT, -- Kecamatan (contoh: Dau, Karangploso, Pujon, Blimbing, Sukun, Sumbermanjing Wetan)
  city TEXT DEFAULT 'Malang',
  whatsapp_number TEXT,
  is_verified BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  
  -- Metadata dinamis berbasis JSONB sesuai location_type:
  -- Untuk 'local_feed_potential': { zone_type: 'pesisir'|'pertanian'|'agroindustri', ingredients: [{ name, form: 'basah'|'tepung', price_per_kg, main_nutrient, max_inclusion_pct, seasonality: 'sepanjang_tahun'|'musiman', technical_note }] }
  -- Untuk 'egg_producer': { daily_capacity_kg, available_stock_kg, sync_from_recording: boolean, egg_grades: ['Besar', 'Sedang', 'Kecil', 'Retak'], feed_highlights: ['Kuning Pekat Lamtoro', 'Cangkang Tebal'], pickup_rules }
  -- Untuk 'egg_distributor': { wholesale_price_per_kg, min_order_kg, delivery_routes: [] }
  -- Untuk 'feed_store': { store_brands: [], available_supplies: [], price_range_summary: '' }
  metadata JSONB DEFAULT '{}'::jsonb,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Index performa query filter & koordinat spasial
CREATE INDEX IF NOT EXISTS idx_map_locations_type ON public.map_locations(location_type);
CREATE INDEX IF NOT EXISTS idx_map_locations_coords ON public.map_locations(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_map_locations_active ON public.map_locations(is_active);
CREATE INDEX IF NOT EXISTS idx_map_locations_district ON public.map_locations(district);

-- 5. Row Level Security (RLS)
ALTER TABLE public.map_locations ENABLE ROW LEVEL SECURITY;

-- Policy: Publik & Authenticated dapat membaca lokasi yang aktif
DROP POLICY IF EXISTS "Public can view active map locations" ON public.map_locations;
CREATE POLICY "Public can view active map locations"
  ON public.map_locations
  FOR SELECT
  USING (is_active = true);

-- Policy: Authenticated users dapat menambahkan lokasi mereka
DROP POLICY IF EXISTS "Users can insert their own map location" ON public.map_locations;
CREATE POLICY "Users can insert their own map location"
  ON public.map_locations
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

-- Policy: Pengguna dapat mengubah lokasi milik mereka sendiri
DROP POLICY IF EXISTS "Users can update their own map location" ON public.map_locations;
CREATE POLICY "Users can update their own map location"
  ON public.map_locations
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Policy: Pengguna dapat menghapus lokasi milik mereka sendiri
DROP POLICY IF EXISTS "Users can delete their own map location" ON public.map_locations;
CREATE POLICY "Users can delete their own map location"
  ON public.map_locations
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- 6. SEED DATA REALISTIS (AREA MALANG RAYA & SEKITARNYA)
-- Menghindari duplikasi dengan mengecek nama
INSERT INTO public.map_locations (
  name,
  location_type,
  precision_mode,
  latitude,
  longitude,
  radius_meters,
  address_summary,
  district,
  city,
  whatsapp_number,
  is_verified,
  is_active,
  metadata
)
VALUES
  -- 1. Potensi Pesisir Sendangbiru (Malang Selatan)
  (
    'Potensi Pesisir Sendangbiru - Sumber Kalsium & Protein Laut',
    'local_feed_potential',
    'exact',
    -8.4321,
    112.6842,
    1500,
    'Kawasan Pesisir Pantai Sendangbiru, Sumbermanjing Wetan',
    'Sumbermanjing Wetan',
    'Kabupaten Malang',
    '6281234567801',
    true,
    true,
    '{
      "zone_type": "pesisir",
      "ingredients": [
        {
          "name": "Tepung Kulit Kerang & Grit Karang",
          "form": "tepung",
          "price_per_kg": 1800,
          "main_nutrient": "Kalsium (Ca) 38.5%, Fosfor 0.4%",
          "max_inclusion_pct": 7,
          "seasonality": "sepanjang_tahun",
          "technical_note": "Wajib dicuci air tawar untuk menghilangkan kadar garam NaCl berlebih sebelum dicampur ke ransum layer."
        },
        {
          "name": "Tepung Ikan Rucah Tangkapan Nelayan",
          "form": "tepung",
          "price_per_kg": 8500,
          "main_nutrient": "Protein Kasar 55.2%, Lemak 8.1%",
          "max_inclusion_pct": 10,
          "seasonality": "musiman",
          "technical_note": "Keringkan hingga kadar air < 12% untuk mencegah bau tengik & aflatoksin."
        },
        {
          "name": "Rumput Laut / Ganggang Kering (Gracilaria)",
          "form": "tepung",
          "price_per_kg": 3200,
          "main_nutrient": "Serat & Mineral Trace, Antioksidan Alami",
          "max_inclusion_pct": 3,
          "seasonality": "sepanjang_tahun",
          "technical_note": "Bagus untuk memperkuat daya tahan unggas terhadap heat stress iklim pesisir."
        }
      ]
    }'::jsonb
  ),

  -- 2. Sentra Pertanian & Hijauan Pujon – Dau
  (
    'Sentra Pertanian & Hijauan Pujon - Dau',
    'local_feed_potential',
    'exact',
    -7.8724,
    112.5126,
    1500,
    'Jl. Raya Pujon - Ngantang KM 4, Pujon, Malang',
    'Pujon',
    'Kabupaten Malang',
    '6281234567802',
    true,
    true,
    '{
      "zone_type": "pertanian",
      "ingredients": [
        {
          "name": "Tepung Daun Lamtoro Kering",
          "form": "tepung",
          "price_per_kg": 2500,
          "main_nutrient": "Protein Kasar 24.3%, Xantofil Alami (Pigmen Kuning Telur)",
          "max_inclusion_pct": 5,
          "seasonality": "sepanjang_tahun",
          "technical_note": "Kandungan mimosin dinonaktifkan melalui penjemuran panas matahari 2 hari."
        },
        {
          "name": "Ampas Tahu Fermentasi Padat",
          "form": "basah",
          "price_per_kg": 1100,
          "main_nutrient": "Protein Kasar 21.8%, Energi Metabolis 2.200 kkal/kg",
          "max_inclusion_pct": 12,
          "seasonality": "sepanjang_tahun",
          "technical_note": "Fermentasi dengan EM4 / ragi tempe selama 3x24 jam untuk menurunkan asam fitat."
        },
        {
          "name": "Jagung Pipil Kering Petani Lokal",
          "form": "tepung",
          "price_per_kg": 5200,
          "main_nutrient": "Energi Metabolis 3.350 kkal/kg, Protein Kasar 8.6%",
          "max_inclusion_pct": 55,
          "seasonality": "sepanjang_tahun",
          "technical_note": "Kadar air 13.5%, bebas jamur Aspergillus flavus."
        }
      ]
    }'::jsonb
  ),

  -- 3. Sentra Maggot BSF & Agroindustri Karangploso
  (
    'Sentra Maggot BSF & Biomassa Karangploso',
    'local_feed_potential',
    'exact',
    -7.8985,
    112.5991,
    1500,
    'Kawasan Edu-Agro Karangploso, Malang',
    'Karangploso',
    'Kabupaten Malang',
    '6281234567803',
    true,
    true,
    '{
      "zone_type": "agroindustri",
      "ingredients": [
        {
          "name": "Maggot BSF Kering (Black Soldier Fly)",
          "form": "tepung",
          "price_per_kg": 7800,
          "main_nutrient": "Protein Kasar 42.4%, Asam Lemak Laurat Antimikroba 28%",
          "max_inclusion_pct": 8,
          "seasonality": "sepanjang_tahun",
          "technical_note": "Pengganti sebagian MBM / tepung ikan untuk menekan FCR dan meningkatkan imunitas usus."
        },
        {
          "name": "Maggot BSF Hidup / Segar",
          "form": "basah",
          "price_per_kg": 5500,
          "main_nutrient": "Protein Kasar 18% (as-fed), Lemak Kasar 14%",
          "max_inclusion_pct": 5,
          "seasonality": "sepanjang_tahun",
          "technical_note": "Diberikan langsung sebagai pakan suplemen siang hari untuk memicu nafsu makan unggas."
        },
        {
          "name": "Limbah Tepung Roti Afkir Kering",
          "form": "tepung",
          "price_per_kg": 2800,
          "main_nutrient": "Karbohidrat Cepat Cerna, Energi 3.600 kkal/kg",
          "max_inclusion_pct": 10,
          "seasonality": "sepanjang_tahun",
          "technical_note": "Perhatikan tanggal kedaluwarsa, tidak berbau apek / berjamur."
        }
      ]
    }'::jsonb
  ),

  -- 4. Peternakan Layer Mandiri Dau (Biosecurity Zone - radius_area)
  (
    'Peternakan Layer Mandiri Dau (Biosecurity Zone)',
    'egg_producer',
    'radius_area',
    -7.9392,
    112.5621,
    1500,
    'Area Perbukitan Dau (Titik Koordinat Disamarkan Demi Biosecurity)',
    'Dau',
    'Kabupaten Malang',
    '6281234567804',
    true,
    true,
    '{
      "daily_capacity_kg": 350,
      "available_stock_kg": 280,
      "sync_from_recording": true,
      "egg_grades": ["Besar", "Sedang", "Kecil", "Retak"],
      "feed_highlights": ["Kuning Telur Pekat (Pakan Lamtoro)", "Ransum Mandiri Rendah Residu Kimia", "Kerabang Cokelat Merata"],
      "pickup_rules": "Pengambilan di Pos Logistik Depan Dau. Wajib konfirmasi H-1 sebelum pukul 16.00 WIB."
    }'::jsonb
  ),

  -- 5. Kandang Layer Wonokoyo – Kedungkandang (exact)
  (
    'Kandang Layer Wonokoyo Makmur (Gudang Distribusi)',
    'egg_producer',
    'exact',
    -7.9942,
    112.6687,
    1500,
    'Jl. Wonokoyo Sentral No. 18, Kedungkandang, Kota Malang',
    'Kedungkandang',
    'Kota Malang',
    '6281234567805',
    true,
    true,
    '{
      "daily_capacity_kg": 500,
      "available_stock_kg": 450,
      "sync_from_recording": true,
      "egg_grades": ["Besar", "Sedang"],
      "feed_highlights": ["Cangkang Tebal Tidak Mudah Pecah", "Sertifikasi NKV & Halal", "Rata-rata Berat 62-64 gram/butir"],
      "pickup_rules": "Gudang buka 07.00 - 17.00 WIB. Bisa langsung timbang di lokasi menggunakan peti telur standar."
    }'::jsonb
  ),

  -- 6. Agen & Grosir Telur Pasar Gadang & Blimbing (egg_distributor)
  (
    'Grosir Telur Segar Gadang & Blimbing Jaya',
    'egg_distributor',
    'exact',
    -8.0123,
    112.6312,
    1500,
    'Kompleks Niaga Pasar Induk Gadang Blok C-12, Kota Malang',
    'Sukun',
    'Kota Malang',
    '6281234567806',
    true,
    true,
    '{
      "wholesale_price_per_kg": 25500,
      "min_order_kg": 50,
      "delivery_routes": ["Malang Kota", "Kepanjen", "Batu", "Singosari - Lawang"]
    }'::jsonb
  ),

  -- 7. Toko Pakan Pabrikan & Obat Ternak Karanglo (feed_store)
  (
    'Poultry Shop & Toko Pakan Ternak Nusantara Karanglo',
    'feed_store',
    'exact',
    -7.9234,
    112.6512,
    1500,
    'Jl. Raden Intan No. 45, Arjosari - Blimbing, Kota Malang',
    'Blimbing',
    'Kota Malang',
    '6281234567807',
    true,
    true,
    '{
      "store_brands": ["Pokphand", "Malindo", "Japfa Comfeed", "Medion"],
      "available_supplies": [
        "Pakan Layer Complete Feed (Konsentrat KLK 36%)",
        "Jagung Giling Ayak Murni",
        "Premix & Multivitamin Vita Stress",
        "Vaksin ND-IB & Antiseptik Kandang"
      ],
      "price_range_summary": "Konsentrat Rp 8.900/kg, Jagung Rp 5.800/kg"
    }'::jsonb
  )
ON CONFLICT (id) DO NOTHING;
