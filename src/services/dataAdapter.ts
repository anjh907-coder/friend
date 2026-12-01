import { DEFAULT_STUDENTS } from '../data/defaultStudents';
import type { StudentProfile } from '../types/profiler';

const STORAGE_KEYS = {
  STUDENTS: 'data_profiler_students_v1',
  COMPLETED: 'data_profiler_completed_v1',
  GAS_URL: 'data_profiler_gas_webapp_url_v1',
} as const;

/**
 * ============================================================================
 * [고정 구글 시트 연동 설정 (GitHub Pages 배포용)]
 * ============================================================================
 * 구글 시트의 Apps Script를 "웹 앱(액세스 권한: 모든 사용자)"으로 배포한 뒤
 * 발급받은 URL (https://script.google.com/macros/s/.../exec)을 아래 상수에 넣거나,
 * 교사용 콘솔의 [구글 시트 연동] 메뉴에 입력한 뒤 [GitHub 배포용 HTML 저장]을 누르면
 * 해당 URL이 고정 내장된 index.html 파일이 생성됩니다.
 */
export const FIXED_GAS_WEB_APP_URL =
  'https://script.google.com/macros/s/AKfycbxKGKpXcv1JU_gT4CMTz1V1l9WBMwWhaRFCGGIlwU69DoVorfD-RuOTcDjsVQXWbMpY/exec';

export const GOOGLE_APPS_SCRIPT_CODE = `/**
 * ============================================================================
 * DATA PROFILER: 용의자 추적 프로토콜 - 고정 구글 시트 백엔드 (Code.gs)
 * ============================================================================
 * [설치 방법]
 * 1. 사용할 구글 시트를 열고 상단 메뉴 [확장 프로그램] -> [Apps Script] 클릭
 * 2. 기존 코드를 모두 지우고 아래 코드를 그대로 붙여넣기 후 저장 (Ctrl+S)
 * 3. 상단 함수 선택에서 'setupSheets' 선택 후 [실행] 클릭 (권한 승인 1회)
 *    -> '학생DB' 시트와 '검거기록' 시트 및 1행 고정 헤더가 자동 생성됩니다.
 * 4. 우측 상단 [배포] -> [새 배포] -> 유형: [웹 앱]
 *    - 다음 사용자 권한으로 실행: 나(교사 계정)
 *    - 액세스 권한이 있는 사용자: 모든 사용자
 * 5. 배포 후 생성된 웹 앱 URL (https://script.google.com/macros/s/.../exec)을 복사하여
 *    웹앱 교사 콘솔의 [구글 시트 연동]에 입력한 뒤 [GitHub 배포용 HTML 저장]으로 배포하세요!
 * ============================================================================
 */

// 현재 구글 시트에 스크립트를 직접 생성한 경우 빈 문자열('')로 두면 자동 고정됩니다.
// 별도 스크립트 프로젝트라면 시트 URL의 /d/ 와 /edit 사이의 ID를 입력하세요.
const FIXED_SPREADSHEET_ID = '';

const SHEET_STUDENTS = '학생DB';
const SHEET_COMPLETED = '검거기록';
const STUDENT_HEADERS = [
  '이름',
  '점심시간활동',
  '최애게임장르',
  '통학수단',
  '선호과목계열',
  '기상시간',
  '발사이즈',
  'MBTI',
  '최애야식',
  '상태메시지',
  '등록시각',
];

function getSpreadsheet_() {
  return FIXED_SPREADSHEET_ID
    ? SpreadsheetApp.openById(FIXED_SPREADSHEET_ID)
    : SpreadsheetApp.getActiveSpreadsheet();
}

/**
 * 최초 1회 실행: 고정 시트 구조('학생DB', '검거기록') 및 헤더 생성
 */
function setupSheets() {
  const ss = getSpreadsheet_();

  let studentSheet = ss.getSheetByName(SHEET_STUDENTS);
  if (!studentSheet) {
    studentSheet = ss.insertSheet(SHEET_STUDENTS);
  }
  if (studentSheet.getLastRow() === 0) {
    studentSheet.getRange(1, 1, 1, STUDENT_HEADERS.length).setValues([STUDENT_HEADERS]);
    studentSheet.getRange(1, 1, 1, STUDENT_HEADERS.length)
      .setFontWeight('bold')
      .setBackground('#E0F2FE')
      .setFontColor('#0F172A');
    studentSheet.setFrozenRows(1);
  }

  let completedSheet = ss.getSheetByName(SHEET_COMPLETED);
  if (!completedSheet) {
    completedSheet = ss.insertSheet(SHEET_COMPLETED);
  }
  if (completedSheet.getLastRow() === 0) {
    completedSheet.getRange(1, 1, 1, 2).setValues([['검거완료이름', '검거시각']]);
    completedSheet.getRange(1, 1, 1, 2)
      .setFontWeight('bold')
      .setBackground('#D1FAE5')
      .setFontColor('#0F172A');
    completedSheet.setFrozenRows(1);
  }
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function readAllStudents_(ss) {
  const sheet = ss.getSheetByName(SHEET_STUDENTS);
  if (!sheet || sheet.getLastRow() <= 1) return [];
  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, STUDENT_HEADERS.length).getValues();
  return rows
    .filter((r) => String(r[0] || '').trim() !== '')
    .map((r, idx) => ({
      id: 'sheet-' + (idx + 2),
      name: String(r[0]).trim(),
      lunchActivity: String(r[1] || '').trim(),
      favoriteGame: String(r[2] || '').trim(),
      commute: String(r[3] || '').trim(),
      favoriteSubject: String(r[4] || '').trim(),
      wakeTime: formatWakeTime_(r[5]),
      shoeSize: Number(r[6]) || 270,
      mbti: String(r[7] || '').trim().toUpperCase(),
      favoriteSnack: String(r[8] || '').trim(),
      statusMessage: String(r[9] || '').trim(),
      createdAt: r[10] ? String(r[10]) : '',
    }));
}

function formatWakeTime_(val) {
  if (val instanceof Date) {
    return Utilities.formatDate(val, Session.getScriptTimeZone(), 'HH:mm');
  }
  return String(val || '07:30').trim();
}

function readCompleted_(ss) {
  const sheet = ss.getSheetByName(SHEET_COMPLETED);
  if (!sheet || sheet.getLastRow() <= 1) return [];
  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues();
  return rows.map((r) => String(r[0] || '').trim()).filter(Boolean);
}

/**
 * GET 요청: 학생 DB 및 검거 기록 전체 조회
 */
function doGet(e) {
  try {
    setupSheets();
    const ss = getSpreadsheet_();
    return jsonResponse_({
      ok: true,
      students: readAllStudents_(ss),
      completed: readCompleted_(ss),
    });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  }
}

/**
 * POST 요청: 학생 등록(중복 이름 갱신), 검거 기록 저장, 출제 기록/전체 DB 초기화
 * (동시 제출 충돌 방지를 위해 LockService 적용)
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    setupSheets();
    const ss = getSpreadsheet_();
    const payload = JSON.parse(e.postData.contents || '{}');
    const action = payload.action;

    if (action === 'saveStudent') {
      const s = payload.data || {};
      const name = String(s.name || '').trim();
      if (!name) return jsonResponse_({ ok: false, error: '이름이 비어 있습니다.' });

      const sheet = ss.getSheetByName(SHEET_STUDENTS);
      const nowStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss');
      const rowValues = [
        name,
        String(s.lunchActivity || ''),
        String(s.favoriteGame || ''),
        String(s.commute || ''),
        String(s.favoriteSubject || ''),
        "'" + String(s.wakeTime || '07:30'), // 텍스트로 고정해 시트 자동 날짜 변환 방지
        Number(s.shoeSize) || 270,
        String(s.mbti || ''),
        String(s.favoriteSnack || ''),
        String(s.statusMessage || ''),
        nowStr,
      ];

      let updated = false;
      const lastRow = sheet.getLastRow();
      if (lastRow > 1) {
        const names = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
        for (let i = 0; i < names.length; i++) {
          if (String(names[i][0]).trim() === name) {
            sheet.getRange(i + 2, 1, 1, STUDENT_HEADERS.length).setValues([rowValues]);
            updated = true;
            break;
          }
        }
      }
      if (!updated) {
        sheet.appendRow(rowValues);
      }
      return jsonResponse_({
        ok: true,
        updated: updated,
        students: readAllStudents_(ss),
      });
    }

    if (action === 'saveCompleted') {
      const names = Array.isArray(payload.completed) ? payload.completed : [];
      const sheet = ss.getSheetByName(SHEET_COMPLETED);
      if (sheet.getLastRow() > 1) {
        sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).clearContent();
      }
      if (names.length > 0) {
        const nowStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss');
        const rows = names.map((n) => [String(n).trim(), nowStr]);
        sheet.getRange(2, 1, rows.length, 2).setValues(rows);
      }
      return jsonResponse_({ ok: true, completed: readCompleted_(ss) });
    }

    if (action === 'resetAll') {
      const studentSheet = ss.getSheetByName(SHEET_STUDENTS);
      if (studentSheet.getLastRow() > 1) {
        studentSheet.getRange(2, 1, studentSheet.getLastRow() - 1, STUDENT_HEADERS.length).clearContent();
      }
      const completedSheet = ss.getSheetByName(SHEET_COMPLETED);
      if (completedSheet.getLastRow() > 1) {
        completedSheet.getRange(2, 1, completedSheet.getLastRow() - 1, 2).clearContent();
      }
      return jsonResponse_({ ok: true, students: [], completed: [] });
    }

    return jsonResponse_({ ok: false, error: '알 수 없는 action입니다.' });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}
`;

export function getActiveGasUrl(): string {
  if (FIXED_GAS_WEB_APP_URL.trim()) {
    return FIXED_GAS_WEB_APP_URL.trim();
  }
  try {
    return (window.localStorage.getItem(STORAGE_KEYS.GAS_URL) || '').trim();
  } catch {
    return '';
  }
}

export function setSavedGasUrl(url: string): void {
  const cleaned = url.trim();
  try {
    if (cleaned) {
      window.localStorage.setItem(STORAGE_KEYS.GAS_URL, cleaned);
    } else {
      window.localStorage.removeItem(STORAGE_KEYS.GAS_URL);
    }
  } catch {
    // Ignore storage error
  }
}

function readLocalStudents(): StudentProfile[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.STUDENTS);
    if (!raw) {
      window.localStorage.setItem(
        STORAGE_KEYS.STUDENTS,
        JSON.stringify(DEFAULT_STUDENTS)
      );
      return [...DEFAULT_STUDENTS];
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
    // Fallback to default dataset
  }
  return [...DEFAULT_STUDENTS];
}

function writeLocalStudents(students: StudentProfile[]): void {
  window.localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(students));
}

function readLocalCompleted(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.COMPLETED);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // Ignore parse error
  }
  return [];
}

function writeLocalCompleted(completed: string[]): void {
  window.localStorage.setItem(STORAGE_KEYS.COMPLETED, JSON.stringify(completed));
}

async function postToGas<T>(
  url: string,
  payload: Record<string, unknown>
): Promise<T> {
  // text/plain avoids CORS preflight (OPTIONS) so GitHub Pages -> Google Apps Script works seamlessly
  const response = await fetch(url, {
    method: 'POST',
    redirect: 'follow',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(`구글 시트 통신 실패 (HTTP ${response.status})`);
  }
  const data = (await response.json()) as T & { ok?: boolean; error?: string };
  if (data.ok === false) {
    throw new Error(data.error || '구글 시트 처리 중 오류가 발생했습니다.');
  }
  return data;
}

export const DataAdapter = {
  isSheetConnected(): boolean {
    return Boolean(getActiveGasUrl());
  },

  async loadAll(): Promise<{
    students: StudentProfile[];
    completed: string[];
    source: 'sheet' | 'local';
  }> {
    const gasUrl = getActiveGasUrl();
    if (gasUrl) {
      const response = await fetch(`${gasUrl}?action=getAll&_t=${Date.now()}`, {
        method: 'GET',
        redirect: 'follow',
      });
      if (!response.ok) {
        throw new Error(`구글 시트 조회 실패 (HTTP ${response.status})`);
      }
      const data = (await response.json()) as {
        ok?: boolean;
        students?: StudentProfile[];
        completed?: string[];
        error?: string;
      };
      if (data.ok === false) {
        throw new Error(data.error || '구글 시트 데이터를 읽지 못했습니다.');
      }
      return {
        students: Array.isArray(data.students) ? data.students : [],
        completed: Array.isArray(data.completed) ? data.completed : [],
        source: 'sheet',
      };
    }

    return {
      students: readLocalStudents(),
      completed: readLocalCompleted(),
      source: 'local',
    };
  },

  async saveStudent(
    newStudent: Omit<StudentProfile, 'id' | 'createdAt'>
  ): Promise<{ students: StudentProfile[]; updated: boolean; source: 'sheet' | 'local' }> {
    const gasUrl = getActiveGasUrl();
    const trimmedName = newStudent.name.trim();

    if (gasUrl) {
      const res = await postToGas<{
        students: StudentProfile[];
        updated: boolean;
      }>(gasUrl, {
        action: 'saveStudent',
        data: { ...newStudent, name: trimmedName },
      });
      return {
        students: Array.isArray(res.students) ? res.students : [],
        updated: Boolean(res.updated),
        source: 'sheet',
      };
    }

    const existing = readLocalStudents();
    const matchIndex = existing.findIndex((s) => s.name.trim() === trimmedName);
    const record: StudentProfile = {
      ...newStudent,
      name: trimmedName,
      id:
        matchIndex >= 0
          ? existing[matchIndex].id
          : `agent-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    const next =
      matchIndex >= 0
        ? existing.map((item, idx) => (idx === matchIndex ? record : item))
        : [...existing, record];

    writeLocalStudents(next);
    return { students: next, updated: matchIndex >= 0, source: 'local' };
  },

  async saveCompleted(completedNames: string[]): Promise<string[]> {
    const unique = Array.from(new Set(completedNames));
    const gasUrl = getActiveGasUrl();
    if (gasUrl) {
      const res = await postToGas<{ completed: string[] }>(gasUrl, {
        action: 'saveCompleted',
        completed: unique,
      });
      return Array.isArray(res.completed) ? res.completed : unique;
    }
    writeLocalCompleted(unique);
    return unique;
  },

  async resetCompletedOnly(): Promise<string[]> {
    return this.saveCompleted([]);
  },

  async resetAllData(): Promise<{
    students: StudentProfile[];
    completed: string[];
  }> {
    const gasUrl = getActiveGasUrl();
    if (gasUrl) {
      await postToGas<{ students: StudentProfile[]; completed: string[] }>(
        gasUrl,
        { action: 'resetAll' }
      );
      return { students: [], completed: [] };
    }
    const defaults = [...DEFAULT_STUDENTS];
    writeLocalStudents(defaults);
    writeLocalCompleted([]);
    return { students: defaults, completed: [] };
  },

  async testConnection(url: string): Promise<{ studentCount: number }> {
    const trimmed = url.trim();
    if (!trimmed.startsWith('https://script.google.com/')) {
      throw new Error(
        'Google Apps Script 웹 앱 URL(https://script.google.com/macros/s/.../exec)을 입력해주세요.'
      );
    }
    const response = await fetch(`${trimmed}?action=getAll&_t=${Date.now()}`, {
      method: 'GET',
      redirect: 'follow',
    });
    if (!response.ok) {
      throw new Error(`연결 실패 (HTTP ${response.status})`);
    }
    const data = (await response.json()) as {
      ok?: boolean;
      students?: StudentProfile[];
      error?: string;
    };
    if (data.ok === false) {
      throw new Error(data.error || '시트 응답 오류');
    }
    return {
      studentCount: Array.isArray(data.students) ? data.students.length : 0,
    };
  },
};
