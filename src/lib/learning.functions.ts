import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { gradeQuiz, deadlinePassed } from './learning-rules';
import { z } from 'zod';

export const getLearningData = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const s = context.supabase;
  const results = await Promise.all([s.from('profiles').select('*'), s.from('user_roles').select('*'), s.from('learning_activity').select('*').order('viewed_at', { ascending: false }), s.from('quiz_results').select('*'), s.from('attendance').select('*').order('day', { ascending: false }), s.from('lkm_responses').select('*'), s.from('quiz_schedule').select('*'), s.from('reflections').select('*').order('created_at', { ascending: false })]);
  for (const r of results) if (r.error) throw new Error(r.error.message);
  return { userId: context.userId, profiles: results[0]?.data ?? [], roles: results[1]?.data ?? [], activity: results[2]?.data ?? [], results: results[3]?.data ?? [], attendance: results[4]?.data ?? [], lkm: results[5]?.data ?? [], schedule: results[6]?.data ?? [], reflections: results[7]?.data ?? [] };
});
export const submitQuiz = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(z.object({ quizId: z.string(), answers: z.array(z.number()) })).handler(async ({ data, context }) => {
  const { data: schedule, error } = await context.supabase.from('quiz_schedule').select('deadline').eq('id', data.quizId).maybeSingle();
  if (error) throw new Error(error.message);
  if (deadlinePassed(schedule?.deadline ?? null, Date.now())) throw new Error('Deadline kuis sudah berakhir.');
  const grade = gradeQuiz(data.quizId, data.answers);
  // Scoring is privileged: clients have no INSERT grant on quiz_results.
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { error: writeError } = await supabaseAdmin.from('quiz_results').upsert({ user_id: context.userId, quiz_id: data.quizId, ...grade, submitted_at: new Date().toISOString() }, { onConflict: 'user_id,quiz_id' });
  if (writeError) throw new Error(writeError.message);
  return grade;
});
export const assignRole = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(z.object({ userId: z.string().uuid(), role: z.enum(['siswa', 'guru', 'admin']) })).handler(async ({ data, context }) => {
  const { data: allowed, error } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
  if (error || !allowed) throw new Error('Hanya admin yang dapat mengubah peran.');
  if (data.userId === context.userId) throw new Error('Peran akun admin sendiri tidak dapat diubah di sini.');
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { error: removeError } = await supabaseAdmin.from('user_roles').delete().eq('user_id', data.userId);
  if (removeError) throw new Error(removeError.message);
  const { error: addError } = await supabaseAdmin.from('user_roles').insert({ user_id: data.userId, role: data.role });
  if (addError) throw new Error(addError.message);
});