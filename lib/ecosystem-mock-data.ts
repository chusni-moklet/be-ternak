import { MapLocation, MapLocationType } from './types';
import { calculateHaversineDistance } from './mock-data';

export const INITIAL_ECOSYSTEM_LOCATIONS: MapLocation[] = [
  // 1. Potensi Pesisir Sendangbiru (Malang Selatan)
  {
    id: 'eco-loc-01-sendangbiru',
    name: 'Potensi Pesisir Sendangbiru - Sumber Kalsium & Protein Laut',
    location_type: 'local_feed_potential',
    precision_mode: 'exact',
    latitude: -8.4321,
    longitude: 112.6842,
    radius_meters: 1500,
    address_summary: 'Kawasan Pesisir Pantai Sendangbiru, Sumbermanjing Wetan',
    district: 'Sumbermanjing Wetan',
    city: 'Kabupaten Malang',
    whatsapp_number: '6281234567801',
    is_verified: true,
    is_active: true,
    metadata: {
      zone_type: 'pesisir',
      ingredients: [
        {
          name: 'Tepung Kulit Kerang & Grit Karang',
          form: 'tepung',
          price_per_kg: 1800,
          main_nutrient: 'Kalsium (Ca) 38.5%, Fosfor 0.4%',
          max_inclusion_pct: 7,
          seasonality: 'sepanjang_tahun',
          technical_note: 'Wajib dicuci air tawar untuk menghilangkan kadar garam NaCl berlebih sebelum dicampur ke ransum layer.',
        },
        {
          name: 'Tepung Ikan Rucah Tangkapan Nelayan',
          form: 'tepung',
          price_per_kg: 8500,
          main_nutrient: 'Protein Kasar 55.2%, Lemak 8.1%',
          max_inclusion_pct: 10,
          seasonality: 'musiman',
          technical_note: 'Keringkan hingga kadar air < 12% untuk mencegah bau tengik & aflatoksin.',
        },
        {
          name: 'Rumput Laut / Ganggang Kering (Gracilaria)',
          form: 'tepung',
          price_per_kg: 3200,
          main_nutrient: 'Serat & Mineral Trace, Antioksidan Alami',
          max_inclusion_pct: 3,
          seasonality: 'sepanjang_tahun',
          technical_note: 'Bagus untuk memperkuat daya tahan unggas terhadap heat stress iklim pesisir.',
        },
      ],
    },
    created_at: '2026-11-20T08:00:00Z',
  },

  // 2. Sentra Pertanian & Hijauan Pujon – Dau
  {
    id: 'eco-loc-02-pujon',
    name: 'Sentra Pertanian & Hijauan Pujon - Dau',
    location_type: 'local_feed_potential',
    precision_mode: 'exact',
    latitude: -7.8724,
    longitude: 112.5126,
    radius_meters: 1500,
    address_summary: 'Jl. Raya Pujon - Ngantang KM 4, Pujon, Malang',
    district: 'Pujon',
    city: 'Kabupaten Malang',
    whatsapp_number: '6281234567802',
    is_verified: true,
    is_active: true,
    metadata: {
      zone_type: 'pertanian',
      ingredients: [
        {
          name: 'Tepung Daun Lamtoro Kering',
          form: 'tepung',
          price_per_kg: 2500,
          main_nutrient: 'Protein Kasar 24.3%, Xantofil Alami (Pigmen Kuning Telur)',
          max_inclusion_pct: 5,
          seasonality: 'sepanjang_tahun',
          technical_note: 'Kandungan mimosin dinonaktifkan melalui penjemuran panas matahari 2 hari.',
        },
        {
          name: 'Ampas Tahu Fermentasi Padat',
          form: 'basah',
          price_per_kg: 1100,
          main_nutrient: 'Protein Kasar 21.8%, Energi Metabolis 2.200 kkal/kg',
          max_inclusion_pct: 12,
          seasonality: 'sepanjang_tahun',
          technical_note: 'Fermentasi dengan EM4 / ragi tempe selama 3x24 jam untuk menurunkan asam fitat.',
        },
        {
          name: 'Jagung Pipil Kering Petani Lokal',
          form: 'tepung',
          price_per_kg: 5200,
          main_nutrient: 'Energi Metabolis 3.350 kkal/kg, Protein Kasar 8.6%',
          max_inclusion_pct: 55,
          seasonality: 'sepanjang_tahun',
          technical_note: 'Kadar air 13.5%, bebas jamur Aspergillus flavus.',
        },
      ],
    },
    created_at: '2026-11-20T08:00:00Z',
  },

  // 3. Sentra Maggot BSF & Agroindustri Karangploso
  {
    id: 'eco-loc-03-karangploso',
    name: 'Sentra Maggot BSF & Biomassa Karangploso',
    location_type: 'local_feed_potential',
    precision_mode: 'exact',
    latitude: -7.8985,
    longitude: 112.5991,
    radius_meters: 1500,
    address_summary: 'Kawasan Edu-Agro Karangploso, Malang',
    district: 'Karangploso',
    city: 'Kabupaten Malang',
    whatsapp_number: '6281234567803',
    is_verified: true,
    is_active: true,
    metadata: {
      zone_type: 'agroindustri',
      ingredients: [
        {
          name: 'Maggot BSF Kering (Black Soldier Fly)',
          form: 'tepung',
          price_per_kg: 7800,
          main_nutrient: 'Protein Kasar 42.4%, Asam Lemak Laurat Antimikroba 28%',
          max_inclusion_pct: 8,
          seasonality: 'sepanjang_tahun',
          technical_note: 'Pengganti sebagian MBM / tepung ikan untuk menekan FCR dan meningkatkan imunitas usus.',
        },
        {
          name: 'Maggot BSF Hidup / Segar',
          form: 'basah',
          price_per_kg: 5500,
          main_nutrient: 'Protein Kasar 18% (as-fed), Lemak Kasar 14%',
          max_inclusion_pct: 5,
          seasonality: 'sepanjang_tahun',
          technical_note: 'Diberikan langsung sebagai pakan suplemen siang hari untuk memicu nafsu makan unggas.',
        },
        {
          name: 'Limbah Tepung Roti Afkir Kering',
          form: 'tepung',
          price_per_kg: 2800,
          main_nutrient: 'Karbohidrat Cepat Cerna, Energi 3.600 kkal/kg',
          max_inclusion_pct: 10,
          seasonality: 'sepanjang_tahun',
          technical_note: 'Perhatikan tanggal kedaluwarsa, tidak berbau apek / berjamur.',
        },
      ],
    },
    created_at: '2026-11-20T08:00:00Z',
  },

  // 4. Peternakan Layer Mandiri Dau (Biosecurity Zone - radius_area)
  {
    id: 'eco-loc-04-dau-farmer',
    name: 'Peternakan Layer Mandiri Dau (Biosecurity Zone)',
    location_type: 'egg_producer',
    precision_mode: 'radius_area',
    latitude: -7.9392,
    longitude: 112.5621,
    radius_meters: 1500,
    address_summary: 'Area Perbukitan Dau (Titik Koordinat Disamarkan Demi Biosecurity)',
    district: 'Dau',
    city: 'Kabupaten Malang',
    whatsapp_number: '6281234567804',
    is_verified: true,
    is_active: true,
    metadata: {
      daily_capacity_kg: 350,
      available_stock_kg: 280,
      sync_from_recording: true,
      egg_grades: ['Besar', 'Sedang', 'Kecil', 'Retak'],
      feed_highlights: [
        'Kuning Telur Pekat (Pakan Lamtoro)',
        'Ransum Mandiri Rendah Residu Kimia',
        'Kerabang Cokelat Merata',
      ],
      pickup_rules: 'Pengambilan di Pos Logistik Depan Dau. Wajib konfirmasi H-1 sebelum pukul 16.00 WIB.',
    },
    created_at: '2026-11-20T08:00:00Z',
  },

  // 5. Kandang Layer Wonokoyo – Kedungkandang (exact)
  {
    id: 'eco-loc-05-wonokoyo-farmer',
    name: 'Kandang Layer Wonokoyo Makmur (Gudang Distribusi)',
    location_type: 'egg_producer',
    precision_mode: 'exact',
    latitude: -7.9942,
    longitude: 112.6687,
    radius_meters: 1500,
    address_summary: 'Jl. Wonokoyo Sentral No. 18, Kedungkandang, Kota Malang',
    district: 'Kedungkandang',
    city: 'Kota Malang',
    whatsapp_number: '6281234567805',
    is_verified: true,
    is_active: true,
    metadata: {
      daily_capacity_kg: 500,
      available_stock_kg: 450,
      sync_from_recording: true,
      egg_grades: ['Besar', 'Sedang'],
      feed_highlights: [
        'Cangkang Tebal Tidak Mudah Pecah',
        'Sertifikasi NKV & Halal',
        'Rata-rata Berat 62-64 gram/butir',
      ],
      pickup_rules: 'Gudang buka 07.00 - 17.00 WIB. Bisa langsung timbang di lokasi menggunakan peti telur standar.',
    },
    created_at: '2026-11-20T08:00:00Z',
  },

  // 6. Agen & Grosir Telur Pasar Gadang & Blimbing (egg_distributor)
  {
    id: 'eco-loc-06-gadang-distributor',
    name: 'Grosir Telur Segar Gadang & Blimbing Jaya',
    location_type: 'egg_distributor',
    precision_mode: 'exact',
    latitude: -8.0123,
    longitude: 112.6312,
    radius_meters: 1500,
    address_summary: 'Kompleks Niaga Pasar Induk Gadang Blok C-12, Kota Malang',
    district: 'Sukun',
    city: 'Kota Malang',
    whatsapp_number: '6281234567806',
    is_verified: true,
    is_active: true,
    metadata: {
      wholesale_price_per_kg: 25500,
      min_order_kg: 50,
      delivery_routes: ['Malang Kota', 'Kepanjen', 'Batu', 'Singosari - Lawang'],
    },
    created_at: '2026-11-20T08:00:00Z',
  },

  // 7. Toko Pakan Pabrikan & Obat Ternak Karanglo (feed_store)
  {
    id: 'eco-loc-07-karanglo-feedstore',
    name: 'Poultry Shop & Toko Pakan Ternak Nusantara Karanglo',
    location_type: 'feed_store',
    precision_mode: 'exact',
    latitude: -7.9234,
    longitude: 112.6512,
    radius_meters: 1500,
    address_summary: 'Jl. Raden Intan No. 45, Arjosari - Blimbing, Kota Malang',
    district: 'Blimbing',
    city: 'Kota Malang',
    whatsapp_number: '6281234567807',
    is_verified: true,
    is_active: true,
    metadata: {
      store_brands: ['Pokphand', 'Malindo', 'Japfa Comfeed', 'Medion'],
      available_supplies: [
        'Pakan Layer Complete Feed (Konsentrat KLK 36%)',
        'Jagung Giling Ayak Murni',
        'Premix & Multivitamin Vita Stress',
        'Vaksin ND-IB & Antiseptik Kandang',
      ],
      price_range_summary: 'Konsentrat Rp 8.900/kg, Jagung Rp 5.800/kg',
    },
    created_at: '2026-11-20T08:00:00Z',
  },
];

// Helper: Teks label jenis layer ekosistem
export function getEcosystemTypeLabel(type: MapLocationType): string {
  switch (type) {
    case 'feed_store':
      return 'Toko Pakan & Obat';
    case 'local_feed_potential':
      return 'Potensi Bahan Lokal';
    case 'egg_producer':
      return 'Pemasok Telur (Kandang)';
    case 'egg_distributor':
      return 'Agen & Grosir Telur';
    default:
      return 'Titik Ekosistem';
  }
}

// Helper: Kode warna & styling untuk 4 layer
export function getEcosystemTypeColor(type: MapLocationType) {
  switch (type) {
    case 'feed_store':
      return {
        name: 'Toko Pakan Pabrikan',
        chipClass: 'border-blue-500/50 bg-blue-500/15 text-blue-300',
        activeClass: 'bg-blue-600 text-white shadow-blue-500/30',
        badgeClass: 'bg-blue-500/15 border-blue-500/30 text-blue-300',
        hex: '#3b82f6',
        hexGlow: 'rgba(59, 130, 246, 0.4)',
        circleFill: '#1d4ed8',
        iconEmoji: '🔵',
        iconName: 'Store',
      };
    case 'local_feed_potential':
      return {
        name: 'Potensi Bahan Lokal',
        chipClass: 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300',
        activeClass: 'bg-emerald-600 text-white shadow-emerald-500/30',
        badgeClass: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300',
        hex: '#10b981',
        hexGlow: 'rgba(16, 185, 129, 0.4)',
        circleFill: '#047857',
        iconEmoji: '🟢',
        iconName: 'Sprout',
      };
    case 'egg_producer':
      return {
        name: 'Kandang Pemasok Telur',
        chipClass: 'border-amber-500/50 bg-amber-500/15 text-amber-300',
        activeClass: 'bg-amber-600 text-white shadow-amber-500/30',
        badgeClass: 'bg-amber-500/15 border-amber-500/30 text-amber-300',
        hex: '#f59e0b',
        hexGlow: 'rgba(245, 158, 11, 0.4)',
        circleFill: '#b45309',
        iconEmoji: '🟠',
        iconName: 'Egg',
      };
    case 'egg_distributor':
      return {
        name: 'Agen & Distributor Telur',
        chipClass: 'border-purple-500/50 bg-purple-500/15 text-purple-300',
        activeClass: 'bg-purple-600 text-white shadow-purple-500/30',
        badgeClass: 'bg-purple-500/15 border-purple-500/30 text-purple-300',
        hex: '#a855f7',
        hexGlow: 'rgba(168, 85, 247, 0.4)',
        circleFill: '#7e22ce',
        iconEmoji: '🟣',
        iconName: 'Truck',
      };
  }
}

// Helper: Filter radius haversine
export function filterEcosystemLocations(
  locations: MapLocation[],
  centerLat: number,
  centerLng: number,
  maxRadiusKm: number
): MapLocation[] {
  return locations
    .map((loc) => {
      const dist = calculateHaversineDistance(
        centerLat,
        centerLng,
        loc.latitude,
        loc.longitude
      );
      return {
        ...loc,
        distance_km: Math.round(dist * 10) / 10,
      };
    })
    .filter((loc) => (loc.distance_km ?? 999) <= maxRadiusKm)
    .sort((a, b) => (a.distance_km ?? 0) - (b.distance_km ?? 0));
}

// Local storage management for fallback persistence
const ECOSYSTEM_STORAGE_KEY = 'be_ternak_ecosystem_locations_v1';

export function loadEcosystemLocationsFromStorage(): MapLocation[] {
  if (typeof window === 'undefined') return INITIAL_ECOSYSTEM_LOCATIONS;
  try {
    const raw = localStorage.getItem(ECOSYSTEM_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(ECOSYSTEM_STORAGE_KEY, JSON.stringify(INITIAL_ECOSYSTEM_LOCATIONS));
      return INITIAL_ECOSYSTEM_LOCATIONS;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return INITIAL_ECOSYSTEM_LOCATIONS;
    }
    return parsed;
  } catch (err) {
    console.error('Failed reading ecosystem locations from storage:', err);
    return INITIAL_ECOSYSTEM_LOCATIONS;
  }
}

export function saveEcosystemLocationToStorage(newLoc: MapLocation): MapLocation[] {
  if (typeof window === 'undefined') return INITIAL_ECOSYSTEM_LOCATIONS;
  try {
    const current = loadEcosystemLocationsFromStorage();
    const updated = [newLoc, ...current.filter((l) => l.id !== newLoc.id)];
    localStorage.setItem(ECOSYSTEM_STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch (err) {
    console.error('Failed saving ecosystem location to storage:', err);
    return INITIAL_ECOSYSTEM_LOCATIONS;
  }
}

// Helper WhatsApp Message Generator
export function createEcosystemWhatsAppLink(
  phone: string | undefined,
  location: MapLocation,
  customQuery?: string
): string {
  if (!phone) return '#';
  const cleanPhone = phone.replace(/[^0-9]/g, '');

  let message = `Halo ${location.name}, saya menemukan titik Anda di Peta Ekosistem be-ternak. `;

  if (location.location_type === 'egg_producer') {
    const readyStock = location.metadata.available_stock_kg || 0;
    message += `Saya tertarik untuk konfirmasi ketersediaan stok telur hari ini (estimasi ${readyStock} kg). Apakah bisa diambil/dikirim? Mohon info harga per kg saat ini. Terima kasih!`;
  } else if (location.location_type === 'local_feed_potential') {
    const ingredientNames = location.metadata.ingredients?.map((i) => i.name).join(', ') || 'bahan pakan lokal';
    message += `Saya tertarik untuk memesan pasokan ${ingredientNames}. Apakah stok bahan tersedia dan berapa minimal pembeliannya? Terima kasih!`;
  } else if (location.location_type === 'egg_distributor') {
    message += `Saya ingin menanyakan harga grosir telur harian dan rute pengiriman untuk area saya. Mohon informasi katalog & minimal order. Terima kasih!`;
  } else {
    message += `Saya ingin menanyakan ketersediaan pakan & suplemen unggas di toko Anda. Terima kasih!`;
  }

  if (customQuery) {
    message += ` (Catatan Tambahan: ${customQuery})`;
  }

  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}
