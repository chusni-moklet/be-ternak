export type LivestockType =
  | 'Ayam Broiler (Pedaging)'
  | 'Ayam Petelur (Layer)'
  | 'Ayam Kampung / Joper'
  | 'Bebek / Itik (Petelur & Pedaging)'
  | 'Burung Puyuh (Layer/Pedaging)';

export type FeedCategory =
  | 'Limbah Pertanian'
  | 'Limbah Agroindustri'
  | 'Limbah Perikanan & Ternak'
  | 'Hijauan & Karotenoid'
  | 'Mineral & Suplemen'
  | 'Lainnya';

export type AvailabilityStatus =
  | 'Melimpah'
  | 'Tersedia'
  | 'Musiman'
  | 'Terbatas';

export type FeedSourceType =
  | 'survey_lapangan'
  | 'google_places'
  | 'komunitas'
  | 'osm_data'
  | 'data_pemerintah';

export interface Region {
  id: string;
  name: string;
  island?: string;
  lat: number;
  lng: number;
  avg_temp_celsius: number;
  market_potential_score: number;
  market_notes: string;
}

export interface GeocodeResult {
  id: string;
  name: string;
  sublabel: string;
  lat: number;
  lng: number;
}

export interface UserGeoLocation {
  lat: number;
  lng: number;
  accuracy?: number;
  timestamp?: number;
  placeName?: string | null;
}

export interface FeedSource {
  id: string;
  region_id?: string;
  supplier_id?: string;
  supplier_name?: string;
  name: string;
  feed_material: string;
  category: FeedCategory | string;
  target_livestock: string[];
  estimated_price_per_kg: number;
  availability_status: AvailabilityStatus | string;
  stock_ton?: number;
  lat: number;
  lng: number;
  distance_km?: number;
  contact_info?: string;
  is_verified?: boolean;
  source_type?: FeedSourceType | string;
  last_verified_at?: string | null;
  verified_by?: string | null;
  created_at?: string;
}

export interface RansumComposition {
  bahan: string;
  persentase: number;
  peran_nutrisi: string;
}

export interface RansumItem {
  nama_ransum: string;
  target_ternak: string;
  komposisi: RansumComposition[];
  kandungan_nutrisi: {
    protein_kasar_est: string;
    energi_metabolis_est: string; // EM (kcal/kg) khas nutrisi unggas
    tdn_energi_est?: string;
    serat_kasar_est: string;
    kalsium_fosfor_est?: string;
  };
  estimasi_biaya_per_kg: number;
  penghematan_komersial: string;
}

export interface ProcessingTip {
  metode: string;
  bahan_target: string;
  tahapan: string[];
  manfaat: string;
  perhatian: string;
}

export interface MarketStrategy {
  potensi_lokal: string;
  saluran_pemasaran: string[];
  efisiensi_usaha: string;
  rekomendasi_aksi: string[];
}

export interface RegionSummary {
  analisis_iklim: string;
  ketersediaan_pakan: string;
  skor_kesesuaian: number;
  status_wilayah: string;
}

export interface AiAnalysisResult {
  ringkasan_wilayah: RegionSummary;
  rekomendasi_ransum: RansumItem[];
  tips_pengolahan: ProcessingTip[];
  strategi_pasar: MarketStrategy;
  source_feed_count: number;
  analyzed_at: string;
  is_mock?: boolean;
  ai_engine?: string;
}

export interface AnalyzeAreaPayload {
  lat: number;
  lng: number;
  radiusKm: number;
  livestockType: LivestockType;
}

export interface CreateFeedSourcePayload {
  name: string;
  feed_material: string;
  category: string;
  target_livestock: string[];
  estimated_price_per_kg: number;
  availability_status: string;
  lat: number;
  lng: number;
  contact_info?: string;
  region_id?: string;
  is_verified?: boolean;
  source_type?: FeedSourceType | string;
}

export interface SupabaseFeedRow {
  id: string;
  region_id?: string | null;
  name: string;
  feed_material: string;
  category: string;
  target_livestock: string[];
  estimated_price_per_kg: number | string;
  availability_status: string;
  contact_info?: string | null;
  is_verified?: boolean | null;
  source_type?: string | null;
  last_verified_at?: string | null;
  lat: number | string;
  lng: number | string;
  distance_km?: number | string | null;
}

export interface SupabaseRegionRow {
  id: string;
  name: string;
  island?: string | null;
  avg_temp_celsius: number | string;
  market_potential_score: number | string;
  market_notes?: string | null;
  center_point?: {
    coordinates?: [number, number];
  } | null;
}

// ============================================================================
// Multi-Role Dashboard & Subscription Types
// ============================================================================

export type UserRole = 'admin' | 'peternak' | 'pemilik_pakan';

export type SubscriptionPlanType =
  | 'free'
  | 'peternak_starter'
  | 'peternak_pro'
  | 'pemasok_umkm'
  | 'pemasok_pro';

export type SubscriptionStatus =
  | 'inactive'
  | 'pending_verification'
  | 'active'
  | 'rejected'
  | 'expired';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  password?: string;
  phone: string;
  role: UserRole;
  business_name: string; // Nama Peternakan atau Nama Usaha Pakan
  location_address: string;
  lat: number;
  lng: number;
  livestock_types?: string[]; // Khusus Peternak (e.g. ['Ayam Petelur (Layer)'])
  poultry_capacity?: number; // Kapasitas populasi unggas (ekor)
  feed_materials?: string[]; // Khusus Pemilik Pakan (e.g. ['Dedak Padi', 'Ampas Tahu'])
  supply_capacity_ton_month?: number; // Kapasitas suplai limbah (ton/bulan)
  subscription_status: SubscriptionStatus;
  subscription_plan: SubscriptionPlanType;
  subscription_paid_amount: number;
  subscription_expires_at?: string | null;
  is_verified: boolean;
  verified_at?: string | null;
  verified_by?: string | null;
  admin_verified?: boolean;
  admin_verified_at?: string | null;
  admin_verified_by?: string | null;
  activation_token?: string | null;
  activation_sent_at?: string | null;
  email_verified_at?: string | null;
  created_at: string;
  updated_at?: string | null;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  phone: string;
  role: 'peternak' | 'pemilik_pakan';
  business_name: string;
  location_address: string;
  lat?: number;
  lng?: number;
  livestock_types?: string[];
  poultry_capacity?: number;
  feed_materials?: string[];
  supply_capacity_ton_month?: number;
}

export type PaymentMethod =
  | 'qris'
  | 'bank_transfer_bca'
  | 'bank_transfer_mandiri'
  | 'bank_transfer_bri';

export interface SubscriptionTransaction {
  id: string;
  user_id: string;
  user_name: string;
  user_role: UserRole;
  business_name: string;
  plan_id: SubscriptionPlanType;
  plan_name: string;
  amount: number;
  payment_method: PaymentMethod;
  payment_ref: string;
  proof_image_url?: string;
  status: 'pending' | 'approved' | 'rejected';
  notes?: string;
  created_at: string;
  verified_at?: string | null;
  verified_by?: string | null;
}

export interface SavedRansum {
  id: string;
  user_id: string;
  title: string;
  livestock_type: string;
  total_cost_per_kg: number;
  savings_percent: string;
  ingredients: {
    bahan: string;
    persentase: number;
    peran: string;
  }[];
  created_at: string;
}

export interface LayerSimulationScenario {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
  params: {
    populasiAwal: number;
    modeAwal: 'pullet' | 'doc';
    hargaBibit: number;
    biayaKandang: number;
    hdpPercent: number;
    beratTelurGram: number;
    feedIntakeGram: number;
    deplesiPercent: number;
    lamaSiklusBulan: number;
    hargaJualTelurKg: number;
    hargaPakanKg: number;
    isUsingAiFeed: boolean;
    biayaOvkPerEkorBulan: number;
    gajiAnakKandangBulan: number;
    listrikAirBulan: number;
    hargaJualAfkirEkor: number;
  };
  results: {
    populasiRataRata: number;
    telurHarianKg: number;
    pakanHarianKg: number;
    fcr: number;
    hppPerKg: number;
    labaBersihBulan: number;
    labaBersihTotal: number;
    rcRatio: number;
    paybackMonths: number;
    savingsPerMonthVsCommercial?: number;
  };
}

// ============================================================================
// Multi-Kandang & Daily Recording Types
// ============================================================================

export type KandangHouseType = 'Open House' | 'Semi-Closed' | 'Closed House';

export interface KandangUnit {
  id: string;
  user_id: string;
  name: string;
  house_type: KandangHouseType;
  strain: string;
  initial_population: number;
  current_population: number;
  chick_in_date: string;
  age_weeks: number;
  created_at: string;
}

export interface DailyRecordingLog {
  id: string;
  user_id: string;
  kandang_id: string;
  kandang_name: string;
  date: string; // YYYY-MM-DD
  dead_count: number;
  cull_count: number;
  final_population: number;
  intact_egg_kg: number;
  intact_egg_count: number;
  avg_egg_weight_gram: number;
  broken_egg_kg: number;
  hdp_percent: number;
  feed_kg: number;
  feed_type: string;
  feed_intake_gram: number;
  fcr: number;
  condition_note: string;
  notes?: string;
  created_at: string;
}

export interface CreateKandangPayload {
  name: string;
  house_type: KandangHouseType;
  strain: string;
  initial_population: number;
  chick_in_date: string;
  age_weeks: number;
}

export interface CreateRecordingPayload {
  kandang_id: string;
  date: string;
  dead_count: number;
  cull_count: number;
  intact_egg_kg: number;
  intact_egg_count: number;
  broken_egg_kg: number;
  feed_kg: number;
  feed_type: string;
  condition_note: string;
  notes?: string;
}

export interface HealthScanResult {
  status_kondisi: string;
  tingkat_risiko: 'Normal' | 'Waspada' | 'Kritis';
  dugaan_gejala: string;
  rekomendasi_tindakan: string;
  model_used?: string;
  scanned_at?: string;
}

// ============================================================================
// PETA EKOSISTEM RANTAI PASOK TERPADU (HULU KE HILIR)
// ============================================================================

export type MapLocationType =
  | 'feed_store'            // Toko Pakan Pabrikan & Obat (🔵)
  | 'local_feed_potential'   // Potensi Bahan Pakan Lokal (🟢)
  | 'egg_producer'          // Kandang Pemasok Telur (🟠)
  | 'egg_distributor';       // Agen & Titik Distribusi Telur (🟣)

export type LocationPrecisionMode =
  | 'exact'                 // Titik koordinat presisi
  | 'radius_area';          // Lingkaran radius 1-2km (Biosecurity)

export type LocalFeedZoneType =
  | 'pesisir'               // Pesisir / Laut
  | 'pertanian'             // Pertanian / Perkebunan
  | 'agroindustri';         // Agroindustri & Biokonversi

export interface FeedIngredient {
  name: string;
  form: 'basah' | 'tepung';
  price_per_kg: number;
  main_nutrient: string;
  max_inclusion_pct: number;
  seasonality: 'sepanjang_tahun' | 'musiman';
  technical_note?: string;
}

export interface LocalFeedMetadata {
  zone_type: LocalFeedZoneType;
  ingredients: FeedIngredient[];
}

export type EggGrade = 'Besar' | 'Sedang' | 'Kecil' | 'Retak';

export interface EggProducerMetadata {
  daily_capacity_kg: number;
  available_stock_kg: number;
  sync_from_recording?: boolean;
  egg_grades: EggGrade[];
  feed_highlights: string[];
  pickup_rules?: string;
}

export interface EggDistributorMetadata {
  wholesale_price_per_kg: number;
  min_order_kg: number;
  delivery_routes: string[];
}

export interface FeedStoreMetadata {
  store_brands: string[];
  available_supplies: string[];
  price_range_summary?: string;
}

export type AnyLocationMetadata = Partial<
  LocalFeedMetadata &
  EggProducerMetadata &
  EggDistributorMetadata &
  FeedStoreMetadata
>;

export interface MapLocation {
  id: string;
  user_id?: string;
  name: string;
  location_type: MapLocationType;
  precision_mode: LocationPrecisionMode;
  latitude: number;
  longitude: number;
  radius_meters: number;
  address_summary: string;
  district?: string;
  city?: string;
  whatsapp_number?: string;
  is_verified: boolean;
  is_active: boolean;
  metadata: AnyLocationMetadata;
  created_at?: string;
  updated_at?: string;
  distance_km?: number; // Nilai jarak dihitung secara real-time
}

// ============================================================================
// PENGATURAN REKENING & QRIS GATEWAY (ADMIN EDITABLE)
// ============================================================================

export interface BankAccountConfig {
  id: string;
  label: string;         // e.g. 'REKENING UTAMA (BCA)'
  bankName: string;      // e.g. 'Bank Central Asia (BCA)'
  accountNumber: string; // e.g. '8820-123-999'
  accountHolder: string; // e.g. 'PT be-ternak Agritech Indonesia'
  isActive: boolean;
}

export interface QrisConfig {
  label: string;         // e.g. 'QRIS DINAMIS MULTI-PAYMENT'
  title: string;         // e.g. 'QRIS Nasional (NMID)'
  merchantName: string;  // e.g. 'PT be-ternak Agritech Indonesia'
  nmid: string;          // e.g. 'ID1020268899120'
  supportedApps: string; // e.g. 'GoPay, OVO, ShopeePay, DANA, BCA Mobile'
  qrisImageUrl: string;  // Data URL base64 gambar QRIS atau URL gambar
  isActive: boolean;
}

export interface PaymentGatewaySettings {
  bankAccounts: BankAccountConfig[];
  qris: QrisConfig;
  updatedAt: string;
}





