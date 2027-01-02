import { NextRequest, NextResponse } from 'next/server';
import {
  checkRateLimit,
  getClientIp,
  isSameOriginRequest,
  logSecurityEvent,
} from '@/lib/security';

const GEO_USER_AGENT = 'be-ternak/1.0 (https://be-ternak.vercel.app; contact@be-ternak.id)';
const ALLOWED_GMAPS_HOSTS = new Set([
  'maps.app.goo.gl',
  'goo.gl',
  'www.google.com',
  'google.com',
  'maps.google.com',
  'www.google.co.id',
  'google.co.id',
  'maps.google.co.id',
]);

function isAllowedGoogleMapsUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    return ALLOWED_GMAPS_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

function parseCoordsFromUrl(rawUrl: string): { lat: number; lng: number; name?: string } | null {
  const decoded = (() => {
    try {
      return decodeURIComponent(rawUrl);
    } catch {
      return rawUrl;
    }
  })();

  let name: string | undefined;
  const placeMatch = decoded.match(/\/place\/([^/@?]+)/);
  if (placeMatch?.[1]) {
    const candidate = placeMatch[1].replace(/\+/g, ' ').trim();
    if (candidate && !/^-?\d+\.\d+,-?\d+\.\d+$/.test(candidate)) {
      name = candidate;
    }
  }

  // 1. Prefer exact pin coordinates (!3d<lat>!4d<lng>) over viewport center (@<lat>,<lng>)
  const exactMatches = [...decoded.matchAll(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/g)];
  if (exactMatches.length > 0) {
    const last = exactMatches[exactMatches.length - 1];
    const lat = parseFloat(last[1]);
    const lng = parseFloat(last[2]);
    if (isValidLatLng(lat, lng)) return { lat, lng, name };
  }

  // 2. Check query/ll/q params
  const paramMatch = decoded.match(/[?&](?:q|query|ll|center|destination)=(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/);
  if (paramMatch) {
    const lat = parseFloat(paramMatch[1]);
    const lng = parseFloat(paramMatch[2]);
    if (isValidLatLng(lat, lng)) return { lat, lng, name };
  }

  // 3. Fallback to @<lat>,<lng>
  const atMatch = decoded.match(/@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/);
  if (atMatch) {
    const lat = parseFloat(atMatch[1]);
    const lng = parseFloat(atMatch[2]);
    if (isValidLatLng(lat, lng)) return { lat, lng, name };
  }

  return null;
}

function isValidLatLng(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

async function fetchWithTimeout(url: string, init: RequestInit = {}, timeoutMs = 5000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

interface BdcAdminItem {
  name?: string;
  description?: string;
  adminLevel?: number;
  order?: number;
}

function stripPrefix(raw: string, prefixes: RegExp[]): string {
  let out = raw.trim();
  for (const re of prefixes) {
    out = out.replace(re, '').trim();
  }
  return out;
}

async function fetchBigDataCloudAdmin(lat: number, lng: number): Promise<{
  village: string;
  district: string;
  city: string;
  province: string;
  postcode: string;
} | null> {
  try {
    const res = await fetchWithTimeout(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=id`,
      {},
      4000
    );
    if (!res.ok) return null;

    const bdc = (await res.json()) as {
      locality?: string;
      city?: string;
      principalSubdivision?: string;
      postcode?: string;
      localityInfo?: {
        administrative?: BdcAdminItem[];
      };
    };

    const admins = Array.isArray(bdc.localityInfo?.administrative)
      ? bdc.localityInfo.administrative
      : [];

    const findAdmin = (levels: number[], keyword: RegExp): string => {
      const byKeyword = admins.find(
        (item) => keyword.test(item.name || '') || keyword.test(item.description || '')
      );
      if (byKeyword?.name) return byKeyword.name.trim();
      const byLevel = admins.find(
        (item) => typeof item.adminLevel === 'number' && levels.includes(item.adminLevel)
      );
      return byLevel?.name?.trim() || '';
    };

    const village = findAdmin([8, 9, 10], /desa|kelurahan|village/i);
    const rawDistrict = findAdmin([7], /kecamatan|subdistrict|district/i);
    const rawCity = findAdmin([6], /kabupaten|kota\b|regency/i);
    const province = findAdmin([5, 4], /provinsi|province/i) || bdc.principalSubdivision || '';

    const district = stripPrefix(
      rawDistrict || (bdc.locality && bdc.locality !== rawCity ? bdc.locality : ''),
      [/^kecamatan\s+/i, /^kec\.?\s+/i]
    );
    const city = rawCity || bdc.city || '';

    return {
      village,
      district,
      city,
      province,
      postcode: bdc.postcode || '',
    };
  } catch {
    return null;
  }
}

async function reverseGeocode(lat: number, lng: number): Promise<{
  address: string;
  district: string;
  city: string;
}> {
  let road = '';
  let village = '';
  let district = '';
  let city = '';
  let province = '';
  let postcode = '';
  let displayName = '';

  // 1. Try Nominatim first (detail jalan & desa)
  try {
    const res = await fetchWithTimeout(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
      {
        headers: {
          'User-Agent': GEO_USER_AGENT,
          'Accept-Language': 'id,en',
        },
      },
      4500
    );
    if (res.ok) {
      const json = (await res.json()) as {
        display_name?: string;
        address?: {
          road?: string;
          hamlet?: string;
          neighbourhood?: string;
          village?: string;
          suburb?: string;
          city_district?: string;
          municipality?: string;
          district?: string;
          city?: string;
          town?: string;
          county?: string;
          state?: string;
          postcode?: string;
        };
      };
      const a = json.address || {};
      road = a.road || '';
      village = a.village || a.suburb || a.hamlet || '';
      district = stripPrefix(
        a.city_district || a.district || a.municipality || '',
        [/^kecamatan\s+/i, /^kec\.?\s+/i]
      );
      city = a.city || a.county || a.town || '';
      province = a.state || '';
      postcode = a.postcode || '';
      displayName = json.display_name || '';
    }
  } catch {
    // fallback below
  }

  // 2. Jika Nominatim gagal ATAU Kecamatan (district) / Kabupaten (city) belum lengkap,
  //    lengkapi dari BigDataCloud administrative polygons (adminLevel 7 = Kecamatan, 6 = Kab/Kota)
  if (!district || !city || !province) {
    const bdc = await fetchBigDataCloudAdmin(lat, lng);
    if (bdc) {
      if (!village && bdc.village) village = bdc.village;
      if (!district && bdc.district) district = bdc.district;
      if (!city && bdc.city) city = bdc.city;
      if (city && bdc.city && !/^(kab|kota)/i.test(city) && /^(kab|kota)/i.test(bdc.city)) {
        city = bdc.city;
      }
      if (!province && bdc.province) province = bdc.province;
      if (!postcode && bdc.postcode) postcode = bdc.postcode;
    }
  }

  const parts = [
    road,
    village && village.toLowerCase() !== district.toLowerCase() ? village : '',
    district ? `Kec. ${district}` : '',
    city,
    province,
    postcode,
  ].filter((v): v is string => Boolean(v && v.trim()));
  const unique = parts.filter((val, idx) => parts.indexOf(val) === idx);

  return {
    address: unique.join(', ') || displayName,
    district,
    city,
  };
}

export async function POST(req: NextRequest) {
  try {
    if (!isSameOriginRequest(req)) {
      logSecurityEvent('csrf.blocked', { path: '/api/resolve-gmaps', ip: getClientIp(req) });
      return NextResponse.json({ success: false, error: 'Origin tidak diizinkan.' }, { status: 403 });
    }

    const ip = getClientIp(req);
    const rl = checkRateLimit(`resolve-gmaps:${ip}`, 30, 60_000);
    if (!rl.allowed) {
      logSecurityEvent('ratelimit.hit', { path: '/api/resolve-gmaps', ip });
      return NextResponse.json(
        { success: false, error: 'Terlalu banyak permintaan. Coba lagi sebentar.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
      );
    }

    const body = (await req.json()) as { input?: string };
    const rawInput = (body.input || '').trim();

    if (!rawInput) {
      return NextResponse.json(
        { success: false, error: 'Silakan tempel link Google Maps, koordinat, atau alamat terlebih dahulu.' },
        { status: 400 }
      );
    }

    let resolvedUrl = rawInput;
    let parsed: { lat: number; lng: number; name?: string } | null = null;

    // Case A: Raw "lat, lng" pasted directly
    const rawCoordMatch = rawInput.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
    if (rawCoordMatch) {
      const lat = parseFloat(rawCoordMatch[1]);
      const lng = parseFloat(rawCoordMatch[2]);
      if (isValidLatLng(lat, lng)) {
        parsed = { lat, lng };
      }
    }

    // Case B: Google Maps URL (full or short link maps.app.goo.gl / goo.gl/maps)
    if (!parsed && /^https?:\/\//i.test(rawInput)) {
      if (!isAllowedGoogleMapsUrl(rawInput)) {
        return NextResponse.json(
          {
            success: false,
            error: 'Link tidak didukung. Gunakan link resmi dari Google Maps (maps.app.goo.gl atau google.com/maps).',
          },
          { status: 400 }
        );
      }

      parsed = parseCoordsFromUrl(rawInput);

      // Follow redirect for short links (maps.app.goo.gl / goo.gl)
      if (!parsed) {
        try {
          const resp = await fetchWithTimeout(
            rawInput,
            {
              method: 'GET',
              redirect: 'follow',
              headers: {
                'User-Agent': 'Mozilla/5.0 (compatible; be-ternak/1.0)',
              },
            },
            6000
          );
          if (resp.url) {
            resolvedUrl = resp.url;
            parsed = parseCoordsFromUrl(resp.url);
          }
          if (!parsed) {
            const html = await resp.text();
            const metaMatch = html.match(/https?:\/\/(?:www\.)?google\.[^"'\s<>]+\/maps[^"'\s<>]*/);
            if (metaMatch?.[0]) {
              resolvedUrl = metaMatch[0].replace(/&amp;/g, '&');
              parsed = parseCoordsFromUrl(resolvedUrl);
            }
          }
        } catch (err) {
          console.warn('[resolve-gmaps] Redirect follow failed:', err);
        }
      }
    }

    // Case C: Plain address text -> forward geocode
    if (!parsed && !/^https?:\/\//i.test(rawInput)) {
      try {
        const nomRes = await fetchWithTimeout(
          `https://nominatim.openstreetmap.org/search?format=json&countrycodes=id&addressdetails=1&limit=1&q=${encodeURIComponent(rawInput)}`,
          {
            headers: {
              'User-Agent': GEO_USER_AGENT,
              'Accept-Language': 'id,en',
            },
          },
          4500
        );
        if (nomRes.ok) {
          const items = (await nomRes.json()) as Array<{ lat: string; lon: string; display_name?: string }>;
          if (items.length > 0) {
            parsed = {
              lat: parseFloat(items[0].lat),
              lng: parseFloat(items[0].lon),
              name: undefined,
            };
          }
        }
      } catch {
        // try Open-Meteo fallback
      }

      if (!parsed) {
        try {
          const omRes = await fetchWithTimeout(
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(rawInput)}&count=1&language=id&format=json&countryCode=ID`,
            {},
            4000
          );
          if (omRes.ok) {
            const json = (await omRes.json()) as {
              results?: Array<{ latitude: number; longitude: number; name: string }>;
            };
            if (json.results && json.results.length > 0) {
              parsed = {
                lat: json.results[0].latitude,
                lng: json.results[0].longitude,
                name: json.results[0].name,
              };
            }
          }
        } catch {
          // ignore
        }
      }
    }

    if (!parsed) {
      return NextResponse.json(
        {
          success: false,
          error:
            'Koordinat belum ditemukan dari input tersebut. Coba salin URL lengkap dari browser Google Maps atau masukkan format koordinat (contoh: -7.975075, 112.673900).',
        },
        { status: 422 }
      );
    }

    const rev = await reverseGeocode(parsed.lat, parsed.lng);

    return NextResponse.json({
      success: true,
      data: {
        lat: Number(parsed.lat.toFixed(6)),
        lng: Number(parsed.lng.toFixed(6)),
        name: parsed.name || '',
        address_summary: rev.address || (!/^https?:\/\//i.test(rawInput) && !rawCoordMatch ? rawInput : ''),
        district: rev.district,
        city: rev.city,
        resolved_url: resolvedUrl,
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        error: err instanceof Error ? err.message : 'Gagal membaca alamat Google Maps.',
      },
      { status: 500 }
    );
  }
}
