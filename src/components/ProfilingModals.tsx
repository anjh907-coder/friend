import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Database,
  Lock,
  RotateCcw,
  ScanSearch,
  ShieldCheck,
  Trophy,
  X,
} from 'lucide-react';
import {
  DataAdapter,
  FIXED_GAS_WEB_APP_URL,
  GOOGLE_APPS_SCRIPT_CODE,
  getActiveGasUrl,
  setSavedGasUrl,
} from '../services/dataAdapter';
import {
  CLUE_FEATURES,
  type ClueKey,
  type StudentProfile,
} from '../types/profiler';
import { formatClueValue } from '../utils/analytics';

const TEACHER_PIN = '1234';

interface PinGateProps {
  onSuccess: () => void;
}

export function TeacherPinGate({ onSuccess }: PinGateProps) {
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const [glitchTick, setGlitchTick] = useState(0);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === TEACHER_PIN) {
      setPinError(false);
      setPinInput('');
      onSuccess();
    } else {
      setPinError(true);
      setGlitchTick((n) => n + 1);
      setPinInput('');
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-76px)] w-full max-w-md items-center justify-center px-4 py-12">
      <div
        key={glitchTick}
        className={`w-full rounded-2xl border bg-white p-8 shadow-lg ${
          pinError ? 'animate-glitch border-rose-400' : 'border-slate-200'
        }`}
      >
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
            <Lock className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-slate-900">
              교사 프로파일링 콘솔 인증
            </h1>
            <p className="text-xs text-slate-500">
              전자칠판 진행 모드 진입을 위해 비밀번호를 입력하세요.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="teacher-pin"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              접근 비밀번호 (기본값: 1234)
            </label>
            <input
              id="teacher-pin"
              type="password"
              inputMode="numeric"
              autoFocus
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value);
                setPinError(false);
              }}
              placeholder="••••"
              className="font-mono-tabular w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3.5 text-center text-2xl tracking-[0.5em] text-slate-900 placeholder-slate-400 focus:border-sky-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-100"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '←'].map(
              (digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => {
                    setPinError(false);
                    if (digit === 'C') setPinInput('');
                    else if (digit === '←') setPinInput((p) => p.slice(0, -1));
                    else if (pinInput.length < 8) setPinInput((p) => p + digit);
                  }}
                  className="font-mono-tabular min-h-[44px] rounded-lg border border-slate-200 bg-slate-50 text-base font-bold text-slate-800 transition-colors hover:border-sky-500 hover:bg-sky-50 hover:text-sky-700"
                >
                  {digit}
                </button>
              )
            )}
          </div>

          {pinError && (
            <p className="flex items-center gap-2 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
              <span>비밀번호가 일치하지 않습니다. 다시 시도해주세요.</span>
            </p>
          )}

          <button
            type="submit"
            className="mt-2 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-5 py-3 text-base font-bold text-white transition-colors hover:bg-sky-700"
          >
            <ShieldCheck className="h-5 w-5" />
            <span>인증 및 콘솔 진입</span>
          </button>
        </form>
      </div>
    </div>
  );
}

interface SheetConfigModalProps {
  onSaved: () => Promise<void>;
  onClose: () => void;
}

export function SheetConfigModal({ onSaved, onClose }: SheetConfigModalProps) {
  const isLockedInCode = Boolean(FIXED_GAS_WEB_APP_URL.trim());
  const [urlInput, setUrlInput] = useState(getActiveGasUrl());
  const [testing, setTesting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const handleTestAndSave = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = isLockedInCode ? FIXED_GAS_WEB_APP_URL.trim() : urlInput.trim();
    if (!cleaned) {
      setSavedGasUrl('');
      await onSaved();
      setStatusMsg({
        type: 'ok',
        text: '구글 시트 연동을 해제하고 로컬 기본 데이터(15명) 모드로 전환했습니다.',
      });
      return;
    }

    setTesting(true);
    setStatusMsg(null);
    try {
      const { studentCount } = await DataAdapter.testConnection(cleaned);
      if (!isLockedInCode) {
        setSavedGasUrl(cleaned);
      }
      await onSaved();
      setStatusMsg({
        type: 'ok',
        text: `고정 구글 시트 연결 정상! 현재 시트에 저장된 학생 ${studentCount}명을 동기화했습니다.`,
      });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : '구글 시트 연결 테스트에 실패했습니다.',
      });
    } finally {
      setTesting(false);
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(GOOGLE_APPS_SCRIPT_CODE);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard error
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="고정 구글 시트 연동 설정"
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Database className="h-5 w-5 text-sky-600" />
            <h3 className="font-display text-xl font-bold text-slate-900">
              고정 구글 시트 연동 상태
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6 overflow-y-auto p-6">
          <form onSubmit={handleTestAndSave} className="space-y-3">
            <label
              htmlFor="gas-url-input"
              className="block text-sm font-bold text-slate-900"
            >
              고정된 Google Apps Script 웹 앱 URL
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id="gas-url-input"
                type="url"
                value={urlInput}
                readOnly={isLockedInCode}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://script.google.com/macros/s/.../exec"
                className={`font-mono-tabular flex-1 rounded-lg border px-4 py-2.5 text-sm focus:outline-none ${
                  isLockedInCode
                    ? 'border-emerald-300 bg-emerald-50/50 text-slate-700'
                    : 'border-slate-300 bg-white text-slate-900 placeholder-slate-400 focus:border-sky-600 focus:ring-2 focus:ring-sky-100'
                }`}
              />
              <button
                type="submit"
                disabled={testing}
                className="inline-flex min-h-[42px] items-center justify-center rounded-lg bg-sky-600 px-5 py-2 text-sm font-bold text-white hover:bg-sky-700 disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {testing
                  ? '연결 확인 중...'
                  : isLockedInCode
                  ? '연결 확인 및 동기화'
                  : '연결 테스트 및 저장'}
              </button>
            </div>
            <p className="text-xs text-slate-500">
              {isLockedInCode
                ? '이 구글 시트 주소가 코드에 영구 고정되어 있어, GitHub에 배포하면 별도 설정 없이 모든 학생·교사 기기에서 자동으로 동일 DB에 연결됩니다.'
                : 'URL을 저장한 뒤 상단 [GitHub 배포용 HTML 저장]을 누르면 이 시트 주소가 자동 고정됩니다.'}
            </p>

            {statusMsg && (
              <div
                className={`rounded-lg border px-4 py-3 text-xs font-semibold ${
                  statusMsg.type === 'ok'
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                    : 'border-rose-300 bg-rose-50 text-rose-800'
                }`}
              >
                {statusMsg.text}
              </div>
            )}
          </form>

          <div className="border-t border-slate-200 pt-5">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-slate-900">
                구글 시트 Apps Script 코드 (Code.gs)
              </h4>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-sky-600 hover:text-sky-700"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    <span>복사 완료</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>코드 전체 복사</span>
                  </>
                )}
              </button>
            </div>
            <pre className="font-mono-tabular max-h-64 overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-800">
              {GOOGLE_APPS_SCRIPT_CODE}
            </pre>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-200 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-100 px-5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}

interface CandidateListModalProps {
  currentTarget: StudentProfile;
  revealedClues: ClueKey[];
  matchingCandidates: StudentProfile[];
  completedStudents: string[];
  onSelectName: (name: string) => void;
  onClose: () => void;
}

export function CandidateListModal({
  currentTarget,
  revealedClues,
  matchingCandidates,
  completedStudents,
  onSelectName,
  onClose,
}: CandidateListModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="현재 조건 후보자 명단"
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5">
          <div>
            <h3 className="font-display text-2xl font-extrabold text-slate-900">
              현재 조건 일치 후보자 명단 ({matchingCandidates.length}명)
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              {revealedClues.length === 0
                ? '아직 공개된 단서가 없어 전체 데이터베이스 인원이 후보로 표시됩니다.'
                : `공개된 ${revealedClues.length}개 단서의 교집합(AND)을 모두 만족하는 용의자입니다.`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {revealedClues.length > 0 && (
          <div className="font-mono-tabular border-b border-slate-200 bg-sky-50 px-6 py-3 text-sm font-semibold text-sky-900">
            AND 조건:{' '}
            {revealedClues
              .map((key) => {
                const meta = CLUE_FEATURES.find((f) => f.key === key);
                return `${meta?.label}=${formatClueValue(currentTarget, key)}`;
              })
              .join('  ∩  ')}
          </div>
        )}

        <div className="overflow-y-auto p-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {matchingCandidates.map((candidate) => {
              const alreadyCaught = completedStudents.includes(candidate.name);
              return (
                <button
                  key={candidate.id}
                  type="button"
                  onClick={() => onSelectName(candidate.name)}
                  className={`flex flex-col items-start justify-between rounded-xl border p-4 text-left transition-colors ${
                    alreadyCaught
                      ? 'border-slate-200 bg-slate-50 text-slate-400 hover:border-slate-300'
                      : 'border-slate-200 bg-white text-slate-900 hover:border-sky-500 hover:bg-sky-50'
                  }`}
                >
                  <span className="font-display text-2xl font-extrabold">
                    {candidate.name}
                  </span>
                  <span className="mt-1 text-xs text-slate-500">
                    {alreadyCaught ? '검거 완료됨' : '클릭하여 입력창 채우기'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-200 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            명단 닫기
          </button>
        </div>
      </div>
    </div>
  );
}

interface CaptureSuccessModalProps {
  target: StudentProfile;
  cluesUsed: number;
  remainingCount: number;
  onNext: () => void;
  onClose: () => void;
}

export function CaptureSuccessModal({
  target,
  cluesUsed,
  remainingCount,
  onNext,
  onClose,
}: CaptureSuccessModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="타겟 특정 완료"
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs"
    >
      <div className="relative w-full max-w-2xl overflow-hidden rounded-2xl border-2 border-emerald-500 bg-white p-8 shadow-2xl">
        <div className="animate-scan-vertical pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-emerald-400/25 to-transparent" />

        <div className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <p className="font-mono-tabular text-sm font-bold text-emerald-700">
            사이버 스캔 일치 · 프로파일 검증 완료
          </p>
          <h3 className="font-display mt-2 text-3xl font-extrabold text-slate-900 sm:text-4xl">
            🎯 타겟 특정 완료! {target.name} 요원입니다.
          </h3>
          <p className="font-mono-tabular mt-2 text-lg font-bold text-sky-700">
            (사용된 단서: {cluesUsed}개 / 9개)
          </p>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm sm:grid-cols-3">
          <div>
            <span className="block text-xs text-slate-500">점심시간활동</span>
            <span className="font-bold text-slate-900">{target.lunchActivity}</span>
          </div>
          <div>
            <span className="block text-xs text-slate-500">최애게임장르</span>
            <span className="font-bold text-slate-900">{target.favoriteGame}</span>
          </div>
          <div>
            <span className="block text-xs text-slate-500">MBTI</span>
            <span className="font-mono-tabular font-extrabold text-sky-700">{target.mbti}</span>
          </div>
          <div>
            <span className="block text-xs text-slate-500">기상시간 / 발사이즈</span>
            <span className="font-mono-tabular font-bold text-emerald-700">
              {target.wakeTime} · {target.shoeSize}mm
            </span>
          </div>
          <div>
            <span className="block text-xs text-slate-500">최애야식</span>
            <span className="font-bold text-slate-900">{target.favoriteSnack}</span>
          </div>
          <div>
            <span className="block text-xs text-slate-500">통학 / 선호과목</span>
            <span className="font-bold text-slate-900">
              {target.commute} · {target.favoriteSubject}
            </span>
          </div>
          <div className="col-span-2 border-t border-slate-200 pt-2 sm:col-span-3">
            <span className="block text-xs text-slate-500">상태메시지</span>
            <span className="font-semibold text-slate-800">“{target.statusMessage}”</span>
          </div>
        </div>

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onNext}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-sky-600 px-7 py-3 text-base font-extrabold text-white transition-colors hover:bg-sky-700"
          >
            <ScanSearch className="h-5 w-5" />
            <span>{remainingCount === 0 ? '최종 결과 확인' : '다음 타겟 스캔'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[48px] items-center rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            단서 보드 계속 보기
          </button>
        </div>
      </div>
    </div>
  );
}

interface AllClearModalProps {
  totalDb: number;
  onResetCompleted: () => void;
  onClose: () => void;
}

export function AllClearModal({
  totalDb,
  onResetCompleted,
  onClose,
}: AllClearModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="전원 검거 완료"
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg rounded-2xl border-2 border-emerald-500 bg-white p-8 text-center shadow-2xl">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
          <Trophy className="h-9 w-9" />
        </div>
        <h3 className="font-display text-3xl font-extrabold text-slate-900">
          전원 검거 완료!
        </h3>
        <p className="mt-3 text-base leading-relaxed text-slate-700">
          데이터베이스에 등록된 <strong className="text-emerald-700">{totalDb}명</strong>의 요원을 모두 성공적으로 프로파일링했습니다.
        </p>
        <p className="mt-1.5 text-sm text-slate-500">
          학생 데이터는 그대로 유지하면서 출제 기록만 초기화하여 새 라운드를 시작할 수 있습니다.
        </p>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={onResetCompleted}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-base font-extrabold text-white transition-colors hover:bg-emerald-700"
          >
            <RotateCcw className="h-5 w-5" />
            <span>출제 기록만 초기화</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}

interface ResetDbConfirmModalProps {
  isSheetConnected: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ResetDbConfirmModal({
  isSheetConnected,
  onConfirm,
  onCancel,
}: ResetDbConfirmModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="전체 데이터베이스 초기화 확인"
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-2xl border border-rose-300 bg-white p-6 shadow-2xl">
        <div className="flex items-center gap-3 text-rose-600">
          <AlertTriangle className="h-6 w-6 shrink-0" />
          <h3 className="font-display text-xl font-bold text-slate-900">
            전체 DB를 초기화할까요?
          </h3>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          {isSheetConnected
            ? '연동된 구글 시트의 학생DB와 검거기록 행이 모두 비워집니다. (1행 헤더는 유지됩니다)'
            : '학생들이 새로 등록한 데이터와 검거 기록이 모두 삭제되고, 기본 더미 데이터 15명으로 되돌아갑니다.'}
        </p>
        <div className="mt-6 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            취소
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-lg bg-rose-600 px-5 py-2 text-sm font-bold text-white hover:bg-rose-700"
          >
            전체 초기화 실행
          </button>
        </div>
      </div>
    </div>
  );
}
