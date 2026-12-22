import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin, isSupabaseConfigured } from '@/lib/supabase';

export interface FeedMetricEntry {
  views_count: number;
  whatsapp_leads: number;
}

// Fallback cache di memori server bila tabel feed_metrics di Supabase belum dibuat
const inMemoryMetrics: Record<string, FeedMetricEntry> = {};

function normalizeFeedId(rawId: string): string {
  return rawId.replace(/^feed-loc-/, '').trim();
}

export async function GET() {
  const result: Record<string, FeedMetricEntry> = { ...inMemoryMetrics };
  let supabaseSynced = false;

  if (isSupabaseConfigured && supabaseAdmin) {
    try {
      const { data, error } = await supabaseAdmin
        .from('feed_metrics')
        .select('feed_id, views_count, whatsapp_leads');

      if (!error && Array.isArray(data)) {
        supabaseSynced = true;
        for (const row of data) {
          const id = String(row.feed_id);
          result[id] = {
            views_count: Number(row.views_count) || 0,
            whatsapp_leads: Number(row.whatsapp_leads) || 0,
          };
          inMemoryMetrics[id] = result[id];
        }
      }
    } catch {
      // Gunakan fallback memori jika tabel belum dimigrasi
    }
  }

  return NextResponse.json(
    {
      success: true,
      supabaseSynced,
      data: result,
    },
    {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
      },
    }
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      feed_id?: string;
      event?: 'view' | 'wa_lead';
    };

    const rawId = (body.feed_id || '').trim();
    const event = body.event;
    if (!rawId || (event !== 'view' && event !== 'wa_lead')) {
      return NextResponse.json(
        { success: false, error: 'Parameter feed_id atau event tidak valid.' },
        { status: 400 }
      );
    }

    const feedId = normalizeFeedId(rawId);
    const current: FeedMetricEntry = inMemoryMetrics[feedId] || {
      views_count: 0,
      whatsapp_leads: 0,
    };

    let next: FeedMetricEntry = {
      views_count: current.views_count + (event === 'view' ? 1 : 0),
      whatsapp_leads: current.whatsapp_leads + (event === 'wa_lead' ? 1 : 0),
    };
    let supabaseSynced = false;

    if (isSupabaseConfigured && supabaseAdmin) {
      try {
        const { data: existing } = await supabaseAdmin
          .from('feed_metrics')
          .select('views_count, whatsapp_leads')
          .eq('feed_id', feedId)
          .maybeSingle();

        const baseViews = Number(existing?.views_count ?? current.views_count) || 0;
        const baseLeads = Number(existing?.whatsapp_leads ?? current.whatsapp_leads) || 0;

        next = {
          views_count: baseViews + (event === 'view' ? 1 : 0),
          whatsapp_leads: baseLeads + (event === 'wa_lead' ? 1 : 0),
        };

        const { error } = await supabaseAdmin.from('feed_metrics').upsert(
          {
            feed_id: feedId,
            views_count: next.views_count,
            whatsapp_leads: next.whatsapp_leads,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'feed_id' }
        );

        if (!error) {
          supabaseSynced = true;
        }
      } catch {
        // Fallback tetap memperbarui cache memori
      }
    }

    inMemoryMetrics[feedId] = next;

    return NextResponse.json({
      success: true,
      supabaseSynced,
      feed_id: feedId,
      data: next,
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        error: err instanceof Error ? err.message : 'Gagal menyimpan metrik.',
      },
      { status: 500 }
    );
  }
}
