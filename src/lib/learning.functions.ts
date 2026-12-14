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

const attendanceStatusSchema = z.enum(['Hadir', 'Sakit', 'Izin', 'Alpha']);

export const saveAttendance = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(z.object({
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  records: z.array(z.object({ userId: z.string().uuid(), status: attendanceStatusSchema })),
})).handler(async ({ data, context }) => {
  const { data: roleRow } = await context.supabase.from('user_roles').select('role').eq('user_id', context.userId).maybeSingle();
  if (roleRow?.role !== 'guru' && roleRow?.role !== 'admin') throw new Error('Hanya guru/admin yang dapat mencatat kehadiran.');
  if (data.records.length === 0) {
    const { error } = await context.supabase.from('attendance').delete().eq('day', data.day);
    if (error) throw new Error(error.message);
    return;
  }
  const rows = data.records.map((r) => ({ user_id: r.userId, day: data.day, status: r.status }));
  const { error } = await context.supabase.from('attendance').upsert(rows, { onConflict: 'user_id,day' });
  if (error) throw new Error(error.message);
});

export const saveSubchapterProgress = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(z.object({
  materialId: z.string(),
  completed: z.boolean(),
})).handler(async ({ data, context }) => {
  const { error } = await context.supabase.from('learning_activity').upsert({
    user_id: context.userId,
    material_id: data.materialId,
    completed: data.completed,
    viewed_at: new Date().toISOString(),
  }, { onConflict: 'user_id,material_id' });
  if (error) throw new Error(error.message);
});

export const saveLkmResponse = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(z.object({
  materialId: z.string(),
  response: z.string(),
})).handler(async ({ data, context }) => {
  const { error } = await context.supabase.from('lkm_responses').upsert({
    user_id: context.userId,
    material_id: data.materialId,
    response: data.response,
    submitted_at: new Date().toISOString(),
  }, { onConflict: 'user_id,material_id' });
  if (error) throw new Error(error.message);
});

export const saveReflection = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(z.object({
  message: z.string().min(1),
})).handler(async ({ data, context }) => {
  const { error } = await context.supabase.from('reflections').insert({ user_id: context.userId, message: data.message });
  if (error) throw new Error(error.message);
});