import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import {
  BUILDER_FIELD,
  BUILDER_LINE_ID,
  MAX_BUILDER_DRAFT_BYTES,
  builderStorageCourseId,
  isBuilderDraftId,
  validateBuilderDraft,
} from '$lib/courses/builder';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

export const GET: RequestHandler = async ({ url }) => {
  const id = url.searchParams.get('id');
  if (!isBuilderDraftId(id)) throw error(400, 'A valid draft id is required');

  const { data, error: readError } = await supabase
    .from('course_copy_overrides')
    .select('value')
    .eq('course_id', builderStorageCourseId(id))
    .eq('line_id', BUILDER_LINE_ID)
    .eq('ply', 0)
    .eq('field', BUILDER_FIELD)
    .maybeSingle();

  if (readError) throw error(500, `Draft read failed: ${readError.message}`);
  if (!data) throw error(404, 'Draft not found');

  const draft = JSON.parse(data.value);
  if (!validateBuilderDraft(draft)) throw error(500, 'Stored draft is invalid');
  return json({ draft });
};

export const PUT: RequestHandler = async ({ request }) => {
  const body = await request.json().catch(() => null);
  const draft = body?.draft;
  if (!validateBuilderDraft(draft)) throw error(400, 'Invalid course draft');

  const value = JSON.stringify(draft);
  if (new TextEncoder().encode(value).length > MAX_BUILDER_DRAFT_BYTES) {
    throw error(413, 'Draft is too large');
  }

  const { error: writeError } = await supabase
    .from('course_copy_overrides')
    .upsert({
      course_id: builderStorageCourseId(draft.id),
      line_id: BUILDER_LINE_ID,
      ply: 0,
      field: BUILDER_FIELD,
      value,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'course_id,line_id,ply,field' });

  if (writeError) throw error(500, `Draft save failed: ${writeError.message}`);
  return json({ ok: true, id: draft.id });
};
