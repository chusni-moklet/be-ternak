import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin, isSupabaseConfigured } from '@/lib/supabase';
import { INITIAL_ECOSYSTEM_LOCATIONS, filterEcosystemLocations } from '@/lib/ecosystem-mock-data';
import { MapLocation, MapLocationType, LocalFeedZoneType } from '@/lib/types';
import { calculateHaversineDistance } from '@/lib/mock-data';

// In-memory cache for fallback and offline persistence during development/demo
const inMemoryEcosystemLocations: MapLocation[] = [...INITIAL_ECOSYSTEM_LOCATIONS];

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const typeParam = searchParams.get('type') as MapLocationType | null;
    const zoneParam = searchParams.get('zone') as LocalFeedZoneType | null;
    const readyStockParam = searchParams.get('readyStockOnly') === 'true';
    const verifiedParam = searchParams.get('verifiedOnly') === 'true';
    const latParam = searchParams.get('lat');
    const lngParam = searchParams.get('lng');
    const radiusParam = searchParams.get('radiusKm');
    const searchParam = searchParams.get('search')?.toLowerCase().trim();

    let locations: MapLocation[] = [];
    let usedSupabase = false;

    if (isSupabaseConfigured && supabaseAdmin) {
      try {
        let query = supabaseAdmin
          .from('map_locations')
          .select('*')
          .eq('is_active', true);

        if (typeParam) {
          query = query.eq('location_type', typeParam);
        }

        if (verifiedParam) {
          query = query.eq('is_verified', true);
        }

        const { data, error } = await query;
        if (!error && Array.isArray(data) && data.length > 0) {
          locations = data as MapLocation[];
          usedSupabase = true;
        }
      } catch (err) {
        console.warn('[EcosystemMap API] Supabase query fallback:', err);
      }
    }

    if (!usedSupabase) {
      locations = [...inMemoryEcosystemLocations];
    }

    // Filter by location_type
    if (typeParam) {
      locations = locations.filter((loc) => loc.location_type === typeParam);
    }

    // Filter by zone (for local_feed_potential)
    if (zoneParam && zoneParam !== ('all' as any)) {
      locations = locations.filter((loc) => {
        if (loc.location_type !== 'local_feed_potential') return true;
        return loc.metadata?.zone_type === zoneParam;
      });
    }

    // Filter by egg ready stock
    if (readyStockParam) {
      locations = locations.filter((loc) => {
        if (loc.location_type !== 'egg_producer') return true;
        return (loc.metadata?.available_stock_kg ?? 0) > 0;
      });
    }

    // Filter by verified status
    if (verifiedParam) {
      locations = locations.filter((loc) => loc.is_verified);
    }

    // Search query filter (name, district, address, ingredients)
    if (searchParam) {
      locations = locations.filter((loc) => {
        const matchesName = loc.name.toLowerCase().includes(searchParam);
        const matchesDistrict = (loc.district || '').toLowerCase().includes(searchParam);
        const matchesAddress = (loc.address_summary || '').toLowerCase().includes(searchParam);
        const matchesIngredients = (loc.metadata?.ingredients || []).some((ing) =>
          ing.name.toLowerCase().includes(searchParam)
        );
        const matchesEggHighlights = (loc.metadata?.feed_highlights || []).some((h) =>
          h.toLowerCase().includes(searchParam)
        );
        return matchesName || matchesDistrict || matchesAddress || matchesIngredients || matchesEggHighlights;
      });
    }

    // Distance calculation & radius filter
    if (latParam && lngParam) {
      const lat = parseFloat(latParam);
      const lng = parseFloat(lngParam);
      const radiusKm = radiusParam ? parseFloat(radiusParam) : 50;

      locations = filterEcosystemLocations(locations, lat, lng, radiusKm);
    }

    return NextResponse.json({
      success: true,
      data: locations,
      total: locations.length,
      isSupabaseActive: usedSupabase,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Gagal memuat titik peta ekosistem.';
    console.error('[EcosystemMap API] Error pada GET /api/map-locations:', error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      name,
      location_type,
      precision_mode = 'exact',
      latitude,
      longitude,
      radius_meters = 1500,
      address_summary,
      district = 'Malang',
      city = 'Malang',
      whatsapp_number = '',
      metadata = {},
      user_id = null,
    } = body;

    if (!name || !location_type || typeof latitude !== 'number' || typeof longitude !== 'number' || !address_summary) {
      return NextResponse.json(
        { error: 'Nama, kategori lokasi, alamat ringkas, dan koordinat (latitude, longitude) wajib diisi.' },
        { status: 400 }
      );
    }

    const newLocation: MapLocation = {
      id: `eco-user-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      user_id: user_id || undefined,
      name,
      location_type,
      precision_mode,
      latitude,
      longitude,
      radius_meters: Number(radius_meters) || 1500,
      address_summary,
      district,
      city,
      whatsapp_number,
      is_verified: false, // Menunggu persetujuan admin
      is_active: true,
      metadata: metadata || {},
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    let usedSupabase = false;

    if (isSupabaseConfigured && supabaseAdmin) {
      try {
        const { data, error } = await supabaseAdmin
          .from('map_locations')
          .insert({
            name: newLocation.name,
            location_type: newLocation.location_type,
            precision_mode: newLocation.precision_mode,
            latitude: newLocation.latitude,
            longitude: newLocation.longitude,
            radius_meters: newLocation.radius_meters,
            address_summary: newLocation.address_summary,
            district: newLocation.district,
            city: newLocation.city,
            whatsapp_number: newLocation.whatsapp_number,
            is_verified: false,
            is_active: true,
            metadata: newLocation.metadata,
            user_id: user_id || null,
          })
          .select()
          .single();

        if (!error && data) {
          newLocation.id = data.id;
          usedSupabase = true;
        }
      } catch (err) {
        console.warn('[EcosystemMap API] Supabase insert fallback to in-memory:', err);
      }
    }

    // Always update in-memory cache as well
    inMemoryEcosystemLocations.unshift(newLocation);

    return NextResponse.json({
      success: true,
      data: newLocation,
      message: 'Lokasi berhasil didaftarkan. Status: Menunggu Verifikasi Administrator be-ternak.',
      isSupabaseActive: usedSupabase,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Gagal mendaftarkan titik lokasi.';
    console.error('[EcosystemMap API] Error pada POST /api/map-locations:', error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
