import {
  CLUE_FEATURES,
  type ClueKey,
  type DatabaseFilterState,
  type StudentProfile,
} from '../types/profiler';

/**
 * Normalize values for strict intersection comparison
 */
function normalizeValue(value: string | number): string {
  return String(value).trim().toLowerCase();
}

/**
 * Filter students using multi-condition AND logic (Database Viewer)
 */
export function filterStudentsByConditions(
  students: StudentProfile[],
  filters: DatabaseFilterState
): StudentProfile[] {
  const query = filters.searchQuery.trim().toLowerCase();

  return students.filter((student) => {
    if (
      filters.lunchActivity &&
      student.lunchActivity !== filters.lunchActivity
    ) {
      return false;
    }
    if (
      filters.favoriteGame &&
      student.favoriteGame !== filters.favoriteGame
    ) {
      return false;
    }
    if (filters.commute && student.commute !== filters.commute) {
      return false;
    }
    if (
      filters.favoriteSubject &&
      student.favoriteSubject !== filters.favoriteSubject
    ) {
      return false;
    }
    if (filters.mbti && student.mbti !== filters.mbti) {
      return false;
    }
    if (query) {
      const searchable = [
        student.name,
        student.lunchActivity,
        student.favoriteGame,
        student.commute,
        student.favoriteSubject,
        student.wakeTime,
        String(student.shoeSize),
        student.mbti,
        student.favoriteSnack,
        student.statusMessage,
      ]
        .join(' ')
        .toLowerCase();
      if (!searchable.includes(query)) {
        return false;
      }
    }
    return true;
  });
}

/**
 * Compute theoretical suspect candidates matching the intersection (AND)
 * of all currently revealed clues for the active target.
 */
export function getCandidatesForRevealedClues(
  allStudents: StudentProfile[],
  target: StudentProfile | null,
  revealedClues: ClueKey[]
): StudentProfile[] {
  if (!target || revealedClues.length === 0) {
    return allStudents;
  }

  return allStudents.filter((student) =>
    revealedClues.every(
      (key) => normalizeValue(student[key]) === normalizeValue(target[key])
    )
  );
}

/**
 * Compute how many students match a single clue value on its own.
 * Useful for showing per-attribute discriminative power on flipped cards.
 */
export function countSingleClueMatches(
  allStudents: StudentProfile[],
  target: StudentProfile | null,
  clueKey: ClueKey
): number {
  if (!target) return allStudents.length;
  const targetVal = normalizeValue(target[clueKey]);
  return allStudents.filter((s) => normalizeValue(s[clueKey]) === targetVal)
    .length;
}

/**
 * Compute Shannon entropy (in bits) of each attribute across the current dataset
 * to help 9th-grade students visually compare Information Gain / discriminative power.
 */
export interface AttributePowerStat {
  key: ClueKey;
  label: string;
  dataType: string;
  uniqueCount: number;
  entropyBits: number;
  normalizedScore: number; // 0 to 100
}

export function computeAttributeDiscriminativePower(
  students: StudentProfile[]
): AttributePowerStat[] {
  const total = students.length;
  if (total === 0) {
    return CLUE_FEATURES.map((f) => ({
      key: f.key,
      label: f.label,
      dataType: f.dataType,
      uniqueCount: 0,
      entropyBits: 0,
      normalizedScore: 0,
    }));
  }

  const maxEntropy = Math.log2(total);

  return CLUE_FEATURES.map((feature) => {
    const counts = new Map<string, number>();
    for (const student of students) {
      const val = normalizeValue(student[feature.key]);
      counts.set(val, (counts.get(val) ?? 0) + 1);
    }

    let entropy = 0;
    for (const count of counts.values()) {
      const p = count / total;
      entropy -= p * Math.log2(p);
    }

    const normalizedScore =
      maxEntropy > 0 ? Math.round((entropy / maxEntropy) * 100) : 0;

    return {
      key: feature.key,
      label: feature.label,
      dataType: feature.dataType,
      uniqueCount: counts.size,
      entropyBits: Number(entropy.toFixed(2)),
      normalizedScore,
    };
  }).sort((a, b) => b.entropyBits - a.entropyBits);
}

/**
 * Format clue value for display with appropriate units
 */
export function formatClueValue(
  student: StudentProfile,
  key: ClueKey
): string {
  if (key === 'shoeSize') {
    return `${student.shoeSize}mm`;
  }
  return String(student[key]);
}
