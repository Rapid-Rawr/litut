import { describe, expect, it } from 'vitest';
import { materials, worksheets } from '@/lib/curriculum';
import { canManage, needsReflection, gradeQuiz, deadlinePassed } from '@/lib/learning-rules';
describe('Learning rules', () => {
  it('has exactly one LKM per material', () => { expect(worksheets.map(w => w.id)).toEqual(materials.map(m => m.id)); expect(new Set(worksheets.map(w => w.id)).size).toBe(materials.length); });
  it('only guru and admin manage teaching settings', () => { expect(canManage('siswa')).toBe(false); expect(canManage('guru')).toBe(true); expect(canManage('admin')).toBe(true); });
  it('requires student reflection before logout', () => { expect(needsReflection('siswa')).toBe(true); expect(needsReflection('guru')).toBe(false); expect(needsReflection('admin')).toBe(false); });
  it('grades correct and wrong answers concretely', () => { expect(gradeQuiz('limit', [2, 2, 2])).toEqual({ score: 3, total: 3 }); expect(gradeQuiz('turunan', [1, 0, 1])).toEqual({ score: 2, total: 3 }); expect(() => gradeQuiz('limit', [2])).toThrow(); });
  it('blocks a quiz after its deadline and allows unscheduled quizzes', () => { expect(deadlinePassed('2026-11-03T10:00:00Z', Date.parse('2026-11-03T10:00:01Z'))).toBe(true); expect(deadlinePassed(null, Date.now())).toBe(false); });
});