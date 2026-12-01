export type DataCategoryType = '범주형' | '수치형' | '단답형' | '비정형';

export interface StudentProfile {
  id: string;
  name: string; // 이름 (정답 판별용 - 게임 중 마스킹)
  lunchActivity: string; // 점심시간활동 (범주형)
  favoriteGame: string; // 최애게임장르 (범주형)
  commute: string; // 통학수단 (범주형)
  favoriteSubject: string; // 선호과목계열 (범주형)
  wakeTime: string; // 기상시간 (수치형, HH:MM)
  shoeSize: number; // 발사이즈 (수치형, mm)
  mbti: string; // MBTI (범주형)
  favoriteSnack: string; // 최애야식 (단답 텍스트)
  statusMessage: string; // 상태메시지 (비정형 텍스트)
  createdAt?: string;
}

export type ClueKey = Exclude<keyof StudentProfile, 'id' | 'name' | 'createdAt'>;

export interface ClueFeatureMeta {
  key: ClueKey;
  indexLabel: string;
  label: string;
  dataType: DataCategoryType;
  unit?: string;
  description: string;
}

export const LUNCH_ACTIVITY_OPTIONS = [
  '운동장(축구·농구)',
  '교실휴식·수다',
  '급식실·매점오픈런',
  '독서·자습',
] as const;

export const FAVORITE_GAME_OPTIONS = [
  'AOS(롤 등)',
  'FPS(발로란트·배그 등)',
  '스포츠(FC온라인 등)',
  '콘솔·스팀',
  '게임안함',
] as const;

export const COMMUTE_OPTIONS = [
  '도보',
  '대중교통(버스)',
  '자전거·퍼스널모빌리티',
  '부모님차량',
] as const;

export const FAVORITE_SUBJECT_OPTIONS = [
  '수학·과학',
  '정보·기술',
  '체육·예체능',
  '인문·사회',
] as const;

export const MBTI_OPTIONS = [
  'ISTJ',
  'ISFJ',
  'INFJ',
  'INTJ',
  'ISTP',
  'ISFP',
  'INFP',
  'INTP',
  'ESTP',
  'ESFP',
  'ENFP',
  'ENTP',
  'ESTJ',
  'ESFJ',
  'ENFJ',
  'ENTJ',
] as const;

export const CLUE_FEATURES: ClueFeatureMeta[] = [
  {
    key: 'lunchActivity',
    indexLabel: '01',
    label: '점심시간활동',
    dataType: '범주형',
    description: '점심시간 주요 활동 패턴',
  },
  {
    key: 'favoriteGame',
    indexLabel: '02',
    label: '최애게임장르',
    dataType: '범주형',
    description: '가장 선호하는 게임 장르',
  },
  {
    key: 'commute',
    indexLabel: '03',
    label: '통학수단',
    dataType: '범주형',
    description: '등하교 이동 수단',
  },
  {
    key: 'favoriteSubject',
    indexLabel: '04',
    label: '선호과목계열',
    dataType: '범주형',
    description: '가장 흥미 있는 교과 계열',
  },
  {
    key: 'wakeTime',
    indexLabel: '05',
    label: '기상시간',
    dataType: '수치형',
    description: '평일 평균 기상 시각 (HH:MM)',
  },
  {
    key: 'shoeSize',
    indexLabel: '06',
    label: '발사이즈',
    dataType: '수치형',
    unit: 'mm',
    description: '운동화 기준 발 치수',
  },
  {
    key: 'mbti',
    indexLabel: '07',
    label: 'MBTI',
    dataType: '범주형',
    description: '16가지 성격 유형 지표',
  },
  {
    key: 'favoriteSnack',
    indexLabel: '08',
    label: '최애야식',
    dataType: '단답형',
    description: '밤에 가장 선호하는 음식',
  },
  {
    key: 'statusMessage',
    indexLabel: '09',
    label: '상태메시지',
    dataType: '비정형',
    description: '나를 표현하는 한 줄 좌우명 또는 TMI',
  },
];

export interface DatabaseFilterState {
  lunchActivity: string;
  favoriteGame: string;
  commute: string;
  favoriteSubject: string;
  mbti: string;
  searchQuery: string;
}

export type ActiveTab = 'register' | 'profiling';
