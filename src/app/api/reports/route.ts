import { createServerSupabase } from '@/lib/supabase-server';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const supabase = await createServerSupabase();
  const { searchParams } = request.nextUrl;

  let query = supabase
    .from('reports')
    .select('*')
    .is('duplicate_of', null)
    .order('created_at', { ascending: false });

  const urgency = searchParams.get('urgency');
  if (urgency) {
    query = query.eq('urgency', urgency);
  }

  const status = searchParams.get('status');
  if (status) {
    query = query.eq('status', status);
  }

  // Exclude terminal statuses from map by default
  const activeOnly = searchParams.get('active');
  if (activeOnly === 'true') {
    query = query.not('status', 'in', '(rescatado,fallecido)');
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabase();
  const body = await request.json();

  const {
    lat, lng, address, description, estimated_people, urgency, photo_url,
    reporter_name, reporter_phone, building_type, signs_of_life,
    hours_since_last_sign, hazards, location_detail,
  } = body;

  if (!lat || !lng || !description || !urgency) {
    return NextResponse.json(
      { error: 'Campos requeridos: lat, lng, description, urgency' },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from('reports')
    .insert({
      lat,
      lng,
      address,
      description,
      estimated_people: estimated_people || 1,
      urgency,
      photo_url,
      reporter_name,
      reporter_phone,
      building_type: building_type || null,
      signs_of_life: signs_of_life || null,
      hours_since_last_sign: hours_since_last_sign ?? null,
      hazards: hazards || null,
      location_detail: location_detail || null,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const supabase = await createServerSupabase();
  const body = await request.json();

  const { id, ...updates } = body;

  if (!id) {
    return NextResponse.json({ error: 'Se requiere el ID del reporte' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('reports')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}
