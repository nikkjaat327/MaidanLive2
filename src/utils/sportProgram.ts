import type { AcademySportProgram } from '../types/index.ts';

export function createEmptySportProgram(): AcademySportProgram {
  return {
    id: `sp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    sportName: '',
    skillLevels: [],
    ageGroups: [],
    genderBatches: [],
    coachingAvailable: false,
    trainingDays: '',
    trainingTimings: '',
    batchCapacity: null,
    coachCount: null,
    coachQualifications: '',
    feeMode: '',
    admissionFee: null,
    monthlyFee: null,
    quarterlyFee: null,
    annualFee: null,
    feeNotes: '',
  };
}

const WEEK_DAYS_LIST = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export function parseSelectedTrainingDays(trainingDays?: string): string[] {
  const raw = String(trainingDays || '').trim();
  if (!raw) return [];
  const lower = raw.toLowerCase();
  if (
    lower.includes('all day') ||
    lower === 'daily' ||
    lower.includes('mon – sun') ||
    lower.includes('mon - sun')
  ) {
    return [...WEEK_DAYS_LIST];
  }
  if (
    lower.includes('mon – sat') ||
    lower.includes('mon - sat') ||
    lower.includes('mon to sat')
  ) {
    return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  }
  if (
    lower.includes('weekday') ||
    lower.includes('mon – fri') ||
    lower.includes('mon - fri')
  ) {
    return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  }
  if (lower.includes('weekend')) {
    return ['Sat', 'Sun'];
  }
  return WEEK_DAYS_LIST.filter((d) => new RegExp(`\\b${d}\\b`, 'i').test(raw));
}
