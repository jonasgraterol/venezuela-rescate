import { createServerSupabase } from '@/lib/supabase-server';
import { NextRequest, NextResponse } from 'next/server';

// Public endpoint: anyone can post an update to an existing report
// (signs of life, additional description, estimated people)
// This does NOT require auth - it's for civilians updating field reports
export async function POST(request: NextRequest) {
  const supabase = await createServerSupabase();
  const body = await request.json();

  const { id, signs_of_life, hours_since_last_sign, estimated_people, description } = body;

  if (!id) {
    return NextResponse.json({ error: 'Se requiere el ID del reporte' }, { status: 400 });
  }

  // Build update object with only allowed public fields
  const updates: Record<string, unknown> = {};
  if (signs_of_life !== undefined) updates.signs_of_life = signs_of_life;
  if (hours_since_last_sign !== undefined) updates.hours_since_last_sign = hours_since_last_sign;
  if (estimated_people !== undefined) updates.estimated_people = estimated_people;
  if (description !== undefined) updates.description = description;

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: 'No hay campos para actualizar' }, { status: 400 });
  }

  // Use service role or bypass RLS for public updates
  // Since RLS only allows authenticated updates, we need to use the anon key
  // with a specific policy. For now, we'll add a special update policy.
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
