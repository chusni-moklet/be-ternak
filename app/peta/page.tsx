'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Navbar from '@/components/ui/Navbar';
import ControlBar from '@/components/ui/ControlBar';
import MetricsOverlay from '@/components/ui/MetricsOverlay';
import AiInsightPanel from '@/components/ui/AiInsightPanel';
import FeedListPanel from '@/components/ui/FeedListPanel';
import EcosystemMap from '@/components/map/EcosystemMap';
import MapFilterBar from '@/components/map/MapFilterBar';
import LocationDetailDrawer from '@/components/map/LocationDetailDrawer';
import AddLocationModal from '@/components/map/AddLocationModal';
import EcosystemListPanel from '@/components/ui/EcosystemListPanel';
import {
  Region,
  FeedSource,
  LivestockType,
  AiAnalysisResult,
  GeocodeResult,
  UserGeoLocation,
  MapLocation,
  MapLocationType,
  LocalFeedZoneType,
  UserProfile,
} from '@/lib/types';
import { INITIAL_REGIONS, INITIAL_FEED_SOURCES, calculateHaversineDistance } from '@/lib/mock-data';
import { INITIAL_ECOSYSTEM_LOCATIONS } from '@/lib/ecosystem-mock-data';
import { requestUserLocation } from '@/lib/geolocation';
import { Sparkles, Layers, Navigation, AlertTriangle, X, Network } from 'lucide-react';

export default function PetaEkosistemPage() {
  // State Regions & Center Focus
  const [regions, setRegions] = useState<Region[]>(INITIAL_REGIONS);
  const [selectedRegionId, setSelectedRegionId] = useState<string>(INITIAL_REGIONS[0].id);
  const [customLocationName, setCustomLocationName] = useState<string | null>(null);
  const [customTemp, setCustomTemp] = useState<number | null>(null);
  const [center, setCenter] = useState<[number, number]>([
    INITIAL_REGIONS[0].lat,
    INITIAL_REGIONS[0].lng,
  ]);
  const [radiusKm, setRadiusKm] = useState<number>(25);
  const [livestockType, setLivestockType] = useState<LivestockType>('Ayam Petelur (Layer)');

  // Ecosystem Locations State & Filters
  const [ecosystemLocations, setEcosystemLocations] = useState<MapLocation[]>(INITIAL_ECOSYSTEM_LOCATIONS);
  const [selectedLayers, setSelectedLayers] = useState<Set<MapLocationType>>(
    new Set(['feed_store', 'local_feed_potential', 'egg_producer', 'egg_distributor'])
  );
  const [selectedZone, setSelectedZone] = useState<LocalFeedZoneType | 'all'>('all');
  const [readyStockOnly, setReadyStockOnly] = useState<boolean>(false);
  const [verifiedOnly, setVerifiedOnly] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedLocation, setSelectedLocation] = useState<MapLocation | null>(null);
  const trackedViewsRef = React.useRef<Set<string>>(new Set());

  const handleOpenLocationDetail = (loc: MapLocation) => {
    setSelectedLocation(loc);
    if (!trackedViewsRef.current.has(loc.id)) {
      trackedViewsRef.current.add(loc.id);
      fetch('/api/feed-metrics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          feed_id: loc.id,
          event: 'view',
        }),
        keepalive: true,
      }).catch(() => {});
    }
  };
  const [isAddLocationModalOpen, setIsAddLocationModalOpen] = useState<boolean>(false);

  // Feeds state (legacy feed sources) + registered users (for full addresses on map popups)
  const [feedSources, setFeedSources] = useState<FeedSource[]>([]);
  const [registeredUsers, setRegisteredUsers] = useState<UserProfile[]>([]);
  const [selectedFeedId, setSelectedFeedId] = useState<string | null>(null);

  // AI & Analysis state
  const [analysisResult, setAnalysisResult] = useState<AiAnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);

  // System & Modal status
  const [isSupabaseActive, setIsSupabaseActive] = useState<boolean>(false);
  const [isGeminiActive, setIsGeminiActive] = useState<boolean>(false);
  const [aiEngineName, setAiEngineName] = useState<string>('Groq AI');

  // Web Geolocation API state
  const [userLocation, setUserLocation] = useState<UserGeoLocation | null>(null);
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [geoNotice, setGeoNotice] = useState<{ type: 'error' | 'success'; message: string } | null>(null);

  // Sidebar Tab state ('ecosystem' | 'insight' | 'list')
  const [activeTab, setActiveTab] = useState<'ecosystem' | 'insight' | 'list'>('ecosystem');

  // Current active region metadata
  const currentRegion = useMemo(() => {
    return (
      regions.find((r) => r.id === selectedRegionId) || {
        id: 'custom',
        name: customLocationName || `Lokasi Peta (${center[0].toFixed(3)}, ${center[1].toFixed(3)})`,
        lat: center[0],
        lng: center[1],
        avg_temp_celsius: customTemp ?? 28.0,
        market_potential_score: 86,
        market_notes: 'Area pilihan pengguna di peta Indonesia',
      }
    );
  }, [regions, selectedRegionId, customLocationName, customTemp, center]);

  // Load regions once on mount
  useEffect(() => {
    async function loadRegions() {
      try {
        const regRes = await fetch('/api/regions');
        if (regRes.ok) {
          const regJson = await regRes.json();
          if (regJson.data && regJson.data.length > 0) {
            setRegions(regJson.data);
            setIsSupabaseActive(regJson.isSupabaseActive || false);
          }
        }
      } catch (err) {
        console.warn('[PetaPakan AI] Loading fallback static regions:', err);
      }
    }

    loadRegions();

    // Load registered users to display full business address on map markers
    fetch('/api/users', { cache: 'no-store' })
      .then((res) => res.json())
      .then((json) => {
        if (json?.success && Array.isArray(json.data)) {
          setRegisteredUsers(json.data);
        }
      })
      .catch(() => {});
  }, []);

  // Load Ecosystem Locations from API
  useEffect(() => {
    async function loadEcosystem() {
      try {
        const res = await fetch(
          `/api/map-locations?lat=${center[0]}&lng=${center[1]}&radiusKm=${radiusKm}`
        );
        if (res.ok) {
          const json = await res.json();
          if (json.data && Array.isArray(json.data) && json.data.length > 0) {
            setEcosystemLocations(json.data);
            if (json.isSupabaseActive) setIsSupabaseActive(true);
          }
        }
      } catch (err) {
        console.warn('[EcosystemMap] Fallback to initial ecosystem dataset:', err);
      }
    }

    loadEcosystem();
  }, [center, radiusKm]);

  // Update legacy feed sources list
  useEffect(() => {
    async function refreshFeeds() {
      try {
        const res = await fetch(
          `/api/feed-sources?lat=${center[0]}&lng=${center[1]}&radiusKm=${radiusKm}`
        );
        if (res.ok) {
          const json = await res.json();
          setFeedSources(json.data || []);
          if (json.isSupabaseActive) setIsSupabaseActive(true);
        }
      } catch {
        const fallback = INITIAL_FEED_SOURCES.map((f) => ({
          ...f,
          distance_km: calculateHaversineDistance(center[0], center[1], f.lat, f.lng),
        }))
          .filter((f) => (f.distance_km ?? 999) <= radiusKm)
          .sort((a, b) => (a.distance_km ?? 0) - (b.distance_km ?? 0));
        setFeedSources(fallback);
      }
    }

    refreshFeeds();
  }, [center, radiusKm]);

  // Gabungkan titik ekosistem (/api/map-locations) + titik pakan real (/api/feed-sources) + alamat lengkap user!
  const allMapLocations = useMemo<MapLocation[]>(() => {
    const mappedFeeds: MapLocation[] = feedSources.map((feed) => {
      const rawPhone = feed.contact_info?.match(/(\+?62|0)8[0-9\-\s]{7,13}/)?.[0] || '';
      const cleanWa = rawPhone.replace(/[^0-9]/g, '').replace(/^0/, '62');
      const normalizedPhone = rawPhone.replace(/[^0-9]/g, '');
      const contactLower = (feed.contact_info || '').toLowerCase();

      // Cocokkan pemilik pakan dengan data user terdaftar untuk menampilkan ALAMAT LENGKAP!
      const owner = registeredUsers.find((u) => {
        if (feed.supplier_id && u.id === feed.supplier_id) return true;
        const uPhone = (u.phone || '').replace(/[^0-9]/g, '');
        if (normalizedPhone && uPhone && (normalizedPhone === uPhone || uPhone.endsWith(normalizedPhone.slice(-8)))) {
          return true;
        }
        if (u.business_name && contactLower.includes(u.business_name.toLowerCase())) return true;
        return false;
      });

      const fullAddress = owner?.location_address?.trim();
      const addressSummary = fullAddress
        ? `${fullAddress}${feed.contact_info ? ` • ${feed.contact_info}` : ''}`
        : feed.contact_info || 'Titik Pakan Alternatif Terdaftar';

      const zone =
        feed.category === 'Limbah Agroindustri'
          ? 'agroindustri'
          : feed.category === 'Mineral & Suplemen' || feed.category === 'Limbah Perikanan & Ternak'
          ? 'pesisir'
          : 'pertanian';

      return {
        id: `feed-loc-${feed.id}`,
        name: feed.name,
        location_type: 'local_feed_potential',
        precision_mode: 'exact',
        latitude: feed.lat,
        longitude: feed.lng,
        radius_meters: 1500,
        address_summary: addressSummary,
        district: '',
        city: '',
        whatsapp_number: cleanWa || (owner?.phone || '').replace(/[^0-9]/g, '').replace(/^0/, '62') || undefined,
        is_verified: Boolean(feed.is_verified),
        is_active: true,
        metadata: {
          zone_type: zone,
          ingredients: [
            {
              name: feed.feed_material,
              form: 'tepung',
              price_per_kg: Number(feed.estimated_price_per_kg) || 0,
              main_nutrient: feed.category,
              max_inclusion_pct: 15,
              seasonality: 'sepanjang_tahun',
              technical_note: `${fullAddress ? `Alamat: ${fullAddress}. ` : ''}Ketersediaan: ${feed.availability_status || 'Tersedia'}. ${feed.contact_info || ''}`,
            },
          ],
        },
        created_at: feed.created_at,
      };
    });

    const combined = [...ecosystemLocations];
    mappedFeeds.forEach((mf) => {
      const dup = combined.some(
        (el) =>
          el.name.toLowerCase().trim() === mf.name.toLowerCase().trim() &&
          Math.abs(el.latitude - mf.latitude) < 0.005 &&
          Math.abs(el.longitude - mf.longitude) < 0.005
      );
      if (!dup) combined.push(mf);
    });
    return combined;
  }, [ecosystemLocations, feedSources, registeredUsers]);

  // Filtered Ecosystem Locations based on active layer chips & sub-filters
  const filteredEcosystemLocations = useMemo(() => {
    let list = allMapLocations.filter((loc) => selectedLayers.has(loc.location_type));

    if (selectedZone !== 'all') {
      list = list.filter((loc) => {
        if (loc.location_type !== 'local_feed_potential') return true;
        return loc.metadata?.zone_type === selectedZone;
      });
    }

    if (readyStockOnly) {
      list = list.filter((loc) => {
        if (loc.location_type !== 'egg_producer') return true;
        return (loc.metadata?.available_stock_kg ?? 0) > 0;
      });
    }

    if (verifiedOnly) {
      list = list.filter((loc) => loc.is_verified);
    }

    const hasSearch = searchQuery.trim().length > 0;
    const searchTokens = searchQuery
      .toLowerCase()
      .split(/[\s,.\-\/]+/)
      .map((t) => t.trim())
      .filter((t) => t.length >= 2);

    const getSearchScore = (loc: MapLocation): number => {
      if (searchTokens.length === 0) return 0;
      const haystack = [
        loc.name,
        loc.district || '',
        loc.city || '',
        loc.address_summary,
        ...(loc.metadata?.ingredients || []).map((ing) => ing.name),
        ...(loc.metadata?.feed_highlights || []),
      ]
        .join(' ')
        .toLowerCase();

      const fullQuery = searchQuery.toLowerCase().trim();
      let score = haystack.includes(fullQuery) ? 10 : 0;
      for (const token of searchTokens) {
        if (haystack.includes(token)) score += 1;
      }
      return score;
    };

    if (hasSearch && searchTokens.length > 0) {
      list = list.filter((loc) => getSearchScore(loc) > 0);
    }

    return list
      .map((loc) => ({
        ...loc,
        distance_km:
          Math.round(calculateHaversineDistance(center[0], center[1], loc.latitude, loc.longitude) * 10) / 10,
      }))
      .filter((loc) => hasSearch || (loc.distance_km ?? 999) <= radiusKm)
      .sort((a, b) => {
        if (hasSearch && searchTokens.length > 0) {
          const scoreDiff = getSearchScore(b) - getSearchScore(a);
          if (scoreDiff !== 0) return scoreDiff;
        }
        return (a.distance_km ?? 0) - (b.distance_km ?? 0);
      });
  }, [
    allMapLocations,
    selectedLayers,
    selectedZone,
    readyStockOnly,
    verifiedOnly,
    searchQuery,
    center,
    radiusKm,
  ]);

  const layerCounts = useMemo(() => {
    const counts: Record<MapLocationType, number> = {
      feed_store: 0,
      local_feed_potential: 0,
      egg_producer: 0,
      egg_distributor: 0,
    };
    allMapLocations.forEach((loc) => {
      if (counts[loc.location_type] !== undefined) {
        counts[loc.location_type]++;
      }
    });
    return counts;
  }, [allMapLocations]);

  const handleToggleLayer = (type: MapLocationType) => {
    setSelectedLayers((prev) => {
      const next = new Set(prev);
      if (next.has(type)) {
        if (next.size > 1) {
          next.delete(type);
        }
      } else {
        next.add(type);
      }
      return next;
    });
  };

  const fetchLocationDetails = async (lat: number, lng: number, preserveName?: string): Promise<string | null> => {
    try {
      const res = await fetch(`/api/geocode?lat=${lat}&lng=${lng}`);
      if (res.ok) {
        const json = (await res.json()) as {
          placeName?: string | null;
          temperature?: number | null;
        };
        if (!preserveName && json.placeName) {
          setCustomLocationName(json.placeName);
        }
        if (typeof json.temperature === 'number') {
          setCustomTemp(json.temperature);
        }
        return json.placeName || null;
      }
    } catch {
      // ignore
    }
    return null;
  };

  const handleRequestGps = async () => {
    setIsLocating(true);
    setGeoNotice(null);
    try {
      const loc = await requestUserLocation();
      setUserLocation(loc);
      setCenter([loc.lat, loc.lng]);
      setSelectedRegionId('custom');
      setCustomLocationName(`Lokasi GPS (${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)})`);
      setCustomTemp(null);

      const resolvedName = await fetchLocationDetails(loc.lat, loc.lng);
      if (resolvedName) {
        setUserLocation((prev) => (prev ? { ...prev, placeName: resolvedName } : prev));
      }

      setGeoNotice({
        type: 'success',
        message: `Koordinat GPS terkunci: ${resolvedName || `${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)}`}`,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal mengakses GPS perangkat Anda.';
      setGeoNotice({ type: 'error', message: msg });
    } finally {
      setIsLocating(false);
    }
  };

  const handleSelectRegion = (regionId: string) => {
    setSelectedRegionId(regionId);
    setCustomLocationName(null);
    setCustomTemp(null);
    setGeoNotice(null);

    const target = regions.find((r) => r.id === regionId);
    if (target) {
      setCenter([target.lat, target.lng]);
    }
  };

  const handleSelectSearchedLocation = (loc: GeocodeResult) => {
    setSelectedRegionId('custom');
    setCustomLocationName(loc.name);
    setCustomTemp(null);
    setCenter([loc.lat, loc.lng]);
    setGeoNotice(null);
    fetchLocationDetails(loc.lat, loc.lng, loc.name);
  };

  const handleMapLocationSelect = (lat: number, lng: number) => {
    setSelectedRegionId('custom');
    setCustomLocationName(null);
    setCustomTemp(null);
    setCenter([lat, lng]);
    setGeoNotice(null);
    fetchLocationDetails(lat, lng);
  };

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    try {
      const res = await fetch('/api/analyze-area', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          region_name: currentRegion.name,
          avg_temp_celsius: currentRegion.avg_temp_celsius,
          feed_sources_count: feedSources.length,
          center_lat: center[0],
          center_lng: center[1],
          radius_km: radiusKm,
          livestock_type: livestockType,
        }),
      });

      if (res.ok) {
        const json = await res.json();
        setAnalysisResult(json.data);
        setIsGeminiActive(json.isGeminiActive || false);
        setAiEngineName(json.engineName || 'Groq AI');
        setActiveTab('insight');
      }
    } catch (err) {
      console.error('[AI Analysis] Error:', err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const avgFeedPrice = useMemo(() => {
    if (feedSources.length === 0) return undefined;
    const prices = feedSources
      .map((f) => f.estimated_price_per_kg)
      .filter((p): p is number => typeof p === 'number' && p > 0);
    if (prices.length === 0) return undefined;
    return Math.round(prices.reduce((a, b) => a + b, 0) / prices.length);
  }, [feedSources]);

  const handleLocationAdded = (newLoc: MapLocation) => {
    setEcosystemLocations((prev) => [newLoc, ...prev.filter((l) => l.id !== newLoc.id)]);
    setSelectedLocation(newLoc);
    setCenter([newLoc.latitude, newLoc.longitude]);
  };

  return (
    <div className="min-h-screen bg-[#070D0B] text-slate-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-slate-950">
      <Navbar
        isSupabaseActive={isSupabaseActive}
        isGeminiActive={isGeminiActive}
        aiEngineName={aiEngineName}
        currentRegionName={currentRegion.name}
      />

      <ControlBar
        regions={regions}
        selectedRegionId={selectedRegionId}
        customLocationName={customLocationName}
        onSelectRegion={handleSelectRegion}
        onSelectSearchedLocation={handleSelectSearchedLocation}
        onRequestGps={handleRequestGps}
        isLocating={isLocating}
        center={center}
        radiusKm={radiusKm}
        onRadiusChange={setRadiusKm}
        livestockType={livestockType}
        onLivestockChange={setLivestockType}
        onAnalyze={handleAnalyze}
        isAnalyzing={isAnalyzing}
        onOpenAddModal={() => setIsAddLocationModalOpen(true)}
      />

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 relative overflow-hidden">
        <section className="lg:col-span-8 relative h-auto lg:h-[calc(100vh-4rem)] border-b lg:border-b-0 lg:border-r border-emerald-950/80 overflow-hidden bg-[#07110d] flex flex-col">
          <MapFilterBar
            selectedLayers={selectedLayers}
            onToggleLayer={handleToggleLayer}
            selectedZone={selectedZone}
            onSelectZone={setSelectedZone}
            readyStockOnly={readyStockOnly}
            onToggleReadyStock={() => setReadyStockOnly((v) => !v)}
            verifiedOnly={verifiedOnly}
            onToggleVerifiedOnly={() => setVerifiedOnly((v) => !v)}
            radiusKm={radiusKm}
            onRadiusChange={setRadiusKm}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onRequestGps={handleRequestGps}
            isLocating={isLocating}
            onOpenAddModal={() => setIsAddLocationModalOpen(true)}
            counts={layerCounts}
          />

          {geoNotice && (
            <div className="absolute top-36 left-4 z-20 pointer-events-auto max-w-sm animate-in fade-in slide-in-from-top-2 duration-200">
              <div
                className={`flex items-start gap-2.5 p-3 rounded-2xl border shadow-xl text-xs backdrop-blur-md ${
                  geoNotice.type === 'error'
                    ? 'bg-rose-950/90 border-rose-500/50 text-rose-200'
                    : 'bg-emerald-950/90 border-emerald-500/50 text-emerald-200'
                }`}
              >
                {geoNotice.type === 'error' ? (
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                ) : (
                  <Navigation className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                )}
                <div className="flex-1 min-w-0 font-medium leading-relaxed">
                  {geoNotice.message}
                </div>
                <button
                  type="button"
                  onClick={() => setGeoNotice(null)}
                  className="text-slate-400 hover:text-white shrink-0 p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          <div className="w-full h-[52vh] sm:h-[58vh] lg:h-full relative">
            <EcosystemMap
              center={center}
              radiusKm={radiusKm}
              locations={filteredEcosystemLocations}
              selectedLocationId={selectedLocation?.id}
              onSelectLocation={handleOpenLocationDetail}
              userLocation={userLocation}
              isLocating={isLocating}
              onRequestGps={handleRequestGps}
              onLocationSelect={handleMapLocationSelect}
            />
          </div>

          <MetricsOverlay
            avgTemp={currentRegion.avg_temp_celsius}
            marketScore={currentRegion.market_potential_score}
            feedCount={filteredEcosystemLocations.length}
            avgPrice={avgFeedPrice}
            regionName={currentRegion.name}
          />

          <LocationDetailDrawer
            location={selectedLocation}
            onClose={() => setSelectedLocation(null)}
          />
        </section>

        <section className="lg:col-span-4 flex flex-col min-h-[500px] lg:h-[calc(100vh-4rem)] bg-[#08120e] relative">
          <div className="h-14 border-b border-emerald-950/80 px-2.5 sm:px-4 flex items-center justify-between shrink-0 bg-[#060c09]/80 backdrop-blur-md">
            <div className="flex items-center gap-1 bg-[#091511] p-1 rounded-xl border border-emerald-900/60 w-full">
              <button
                onClick={() => setActiveTab('ecosystem')}
                className={`flex-1 flex items-center justify-center gap-1 py-1.5 px-1.5 sm:px-2 rounded-lg text-[11px] sm:text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  activeTab === 'ecosystem'
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 shadow-md shadow-emerald-500/20'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Network className={`w-3.5 h-3.5 shrink-0 ${activeTab === 'ecosystem' ? 'text-slate-950' : 'text-emerald-400'}`} />
                <span>Rantai Pasok</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-emerald-950 border border-emerald-800 text-emerald-300 font-extrabold">
                  {filteredEcosystemLocations.length}
                </span>
              </button>

              <button
                onClick={() => setActiveTab('insight')}
                className={`flex-1 flex items-center justify-center gap-1 py-1.5 px-1.5 sm:px-2 rounded-lg text-[11px] sm:text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  activeTab === 'insight'
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 shadow-md shadow-emerald-500/20'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Sparkles className={`w-3.5 h-3.5 ${activeTab === 'insight' ? 'fill-slate-950' : 'text-emerald-400'}`} />
                <span>Insight AI</span>
                {analysisResult && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 ml-0.5 animate-pulse" />
                )}
              </button>

              <button
                onClick={() => setActiveTab('list')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'list'
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 shadow-md shadow-emerald-500/20'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Layers className={`w-3.5 h-3.5 ${activeTab === 'list' ? 'text-slate-950' : 'text-teal-400'}`} />
                <span>Titik Pakan</span>
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto overflow-x-hidden">
            {activeTab === 'ecosystem' && (
              <EcosystemListPanel
                locations={filteredEcosystemLocations}
                onSelectLocation={(loc) => {
                  handleOpenLocationDetail(loc);
                  setCenter([loc.latitude, loc.longitude]);
                }}
                selectedLocationId={selectedLocation?.id}
                onOpenAddModal={() => setIsAddLocationModalOpen(true)}
              />
            )}

            {activeTab === 'insight' && (
              <AiInsightPanel
                analysis={analysisResult}
                isAnalyzing={isAnalyzing}
                livestockType={livestockType}
                onTriggerAnalyze={handleAnalyze}
              />
            )}

            {activeTab === 'list' && (
              <FeedListPanel
                feedSources={feedSources}
                onFocusFeed={(feed) => {
                  setSelectedFeedId(feed.id);
                  setCenter([feed.lat, feed.lng]);
                }}
                onVerifyFeed={async (feedId) => {
                  await fetch('/api/feed-sources', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ id: feedId, is_verified: true }),
                  });
                }}
                onOpenAddModal={() => setIsAddLocationModalOpen(true)}
                selectedFeedId={selectedFeedId}
                radiusKm={radiusKm}
              />
            )}
          </div>
        </section>
      </main>

      <AddLocationModal
        isOpen={isAddLocationModalOpen}
        onClose={() => setIsAddLocationModalOpen(false)}
        onLocationAdded={handleLocationAdded}
        initialCoords={center}
      />
    </div>
  );
}
