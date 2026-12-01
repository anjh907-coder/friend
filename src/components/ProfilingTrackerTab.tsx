import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Crosshair,
  Database,
  Eye,
  Lock,
  Maximize2,
  Minimize2,
  RefreshCw,
  RotateCcw,
  ScanSearch,
  Trash2,
  Users,
  Zap,
} from 'lucide-react';
import {
  CLUE_FEATURES,
  type ClueFeatureMeta,
  type ClueKey,
  type StudentProfile,
} from '../types/profiler';
import {
  countSingleClueMatches,
  formatClueValue,
  getCandidatesForRevealedClues,
} from '../utils/analytics';
import { ParticleBurst } from './ParticleBurst';
import {
  AllClearModal,
  CandidateListModal,
  CaptureSuccessModal,
  ResetDbConfirmModal,
  SheetConfigModal,
  TeacherPinGate,
} from './ProfilingModals';

interface ProfilingTrackerTabProps {
  students: StudentProfile[];
  completedStudents: string[];
  isSheetConnected: boolean;
  syncing: boolean;
  isAuthenticated: boolean;
  onAuthenticate: () => void;
  onLock: () => void;
  onSyncFromSheet: () => Promise<void>;
  onMarkCompleted: (studentName: string) => Promise<void>;
  onResetCompletedOnly: () => Promise<void>;
  onResetAllData: () => Promise<void>;
}

function getValueTypographyClass(key: ClueKey, value: string): string {
  if (key === 'mbti' || key === 'shoeSize' || key === 'wakeTime') {
    return 'font-display font-extrabold text-[2.75rem] xl:text-[3.5rem] leading-none tracking-tight';
  }
  if (key === 'favoriteSnack') {
    return value.length <= 5
      ? 'font-display font-extrabold text-[2.75rem] xl:text-[3.4rem] leading-tight'
      : 'font-display font-bold text-[2.25rem] xl:text-[2.75rem] leading-tight';
  }
  if (key === 'statusMessage') {
    return value.length <= 16
      ? 'font-bold text-[1.85rem] xl:text-[2.35rem] leading-snug break-keep'
      : 'font-bold text-[1.45rem] xl:text-[1.85rem] leading-snug break-keep';
  }
  return value.length <= 8
    ? 'font-display font-bold text-[2.5rem] xl:text-[3rem] leading-tight break-keep'
    : 'font-display font-bold text-[1.95rem] xl:text-[2.45rem] leading-tight break-keep';
}

export function ProfilingTrackerTab({
  students,
  completedStudents,
  isSheetConnected,
  syncing,
  isAuthenticated,
  onAuthenticate,
  onLock,
  onSyncFromSheet,
  onMarkCompleted,
  onResetCompletedOnly,
  onResetAllData,
}: ProfilingTrackerTabProps) {
  const [currentTarget, setCurrentTarget] = useState<StudentProfile | null>(null);
  const [revealedClues, setRevealedClues] = useState<ClueKey[]>([]);
  const [lastDropInfo, setLastDropInfo] = useState<{
    featureLabel: string;
    before: number;
    after: number;
  } | null>(null);
  const [isScanning, setIsScanning] = useState(false);

  const [guessInput, setGuessInput] = useState('');
  const [mismatchMessage, setMismatchMessage] = useState<string | null>(null);
  const [glitchTick, setGlitchTick] = useState(0);

  const [showCandidatesModal, setShowCandidatesModal] = useState(false);
  const [showResetDbConfirm, setShowResetDbConfirm] = useState(false);
  const [showAllClearModal, setShowAllClearModal] = useState(false);
  const [showSheetConfigModal, setShowSheetConfigModal] = useState(false);
  const [captureResult, setCaptureResult] = useState<{
    target: StudentProfile;
    cluesUsed: number;
  } | null>(null);
  const [particleActive, setParticleActive] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const guessInputRef = useRef<HTMLInputElement | null>(null);

  const remainingTargets = useMemo(
    () => students.filter((s) => !completedStudents.includes(s.name)),
    [students, completedStudents]
  );

  const matchingCandidates = useMemo(
    () => getCandidatesForRevealedClues(students, currentTarget, revealedClues),
    [students, currentTarget, revealedClues]
  );

  const isHighInfoGain =
    Boolean(currentTarget) &&
    revealedClues.length > 0 &&
    matchingCandidates.length === 1;

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  useEffect(() => {
    if (currentTarget && !students.some((s) => s.name === currentTarget.name)) {
      setCurrentTarget(null);
      setRevealedClues([]);
      setLastDropInfo(null);
    }
  }, [students, currentTarget]);

  const triggerParticles = () => {
    setParticleActive(false);
    requestAnimationFrame(() => {
      setParticleActive(true);
    });
    window.setTimeout(() => setParticleActive(false), 2600);
  };

  const handleScanNewTarget = () => {
    setMismatchMessage(null);
    setGuessInput('');
    setCaptureResult(null);

    if (students.length === 0) {
      setMismatchMessage('등록된 학생 데이터가 없습니다. 먼저 학생들이 요원 등록을 완료해야 합니다.');
      return;
    }

    if (remainingTargets.length === 0) {
      setCurrentTarget(null);
      setRevealedClues([]);
      setLastDropInfo(null);
      setShowAllClearModal(true);
      triggerParticles();
      return;
    }

    setIsScanning(true);
    setRevealedClues([]);
    setLastDropInfo(null);

    const pool =
      remainingTargets.length > 1 && currentTarget
        ? remainingTargets.filter((s) => s.name !== currentTarget.name)
        : remainingTargets;
    const picked = pool[Math.floor(Math.random() * pool.length)];

    window.setTimeout(() => {
      setCurrentTarget(picked);
      setIsScanning(false);
    }, 340);
  };

  const handleRevealClue = (feature: ClueFeatureMeta) => {
    if (!currentTarget || isScanning) return;
    if (revealedClues.includes(feature.key)) return;

    const beforeCount = matchingCandidates.length;
    const nextRevealed = [...revealedClues, feature.key];
    const afterCandidates = getCandidatesForRevealedClues(
      students,
      currentTarget,
      nextRevealed
    );

    setRevealedClues(nextRevealed);
    setLastDropInfo({
      featureLabel: feature.label,
      before: beforeCount,
      after: afterCandidates.length,
    });
    setMismatchMessage(null);
  };

  const handleGuessSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentTarget) return;

    const entered = guessInput.trim();
    if (!entered) {
      setMismatchMessage('⚠️ 데이터 불일치! 학생 이름을 먼저 입력해주세요.');
      setGlitchTick((n) => n + 1);
      return;
    }

    if (entered === currentTarget.name.trim()) {
      const solvedTarget = currentTarget;
      const usedCount = revealedClues.length;
      setMismatchMessage(null);
      setGuessInput('');
      triggerParticles();

      await onMarkCompleted(solvedTarget.name);

      setRevealedClues(CLUE_FEATURES.map((f) => f.key));
      setCaptureResult({ target: solvedTarget, cluesUsed: usedCount });
    } else {
      setMismatchMessage('⚠️ 데이터 불일치! 현재 조건과 맞지 않는 대상입니다.');
      setGlitchTick((n) => n + 1);
      guessInputRef.current?.select();
    }
  };

  const handleCloseCaptureAndNext = () => {
    setCaptureResult(null);
    if (remainingTargets.length === 0) {
      setCurrentTarget(null);
      setRevealedClues([]);
      setShowAllClearModal(true);
      triggerParticles();
    } else {
      handleScanNewTarget();
    }
  };

  const handleResetCompleted = async () => {
    await onResetCompletedOnly();
    setShowAllClearModal(false);
    setCaptureResult(null);
    setCurrentTarget(null);
    setRevealedClues([]);
    setLastDropInfo(null);
    setMismatchMessage(null);
  };

  const handleConfirmResetAllDb = async () => {
    await onResetAllData();
    setShowResetDbConfirm(false);
    setShowAllClearModal(false);
    setCaptureResult(null);
    setCurrentTarget(null);
    setRevealedClues([]);
    setLastDropInfo(null);
    setMismatchMessage(null);
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore browser fullscreen restriction
    }
  };

  if (!isAuthenticated) {
    return <TeacherPinGate onSuccess={onAuthenticate} />;
  }

  const totalDb = students.length;
  const completedCount = students.filter((s) =>
    completedStudents.includes(s.name)
  ).length;
  const remainingCount = remainingTargets.length;
  const candidateRatio =
    totalDb > 0 ? Math.round((matchingCandidates.length / totalDb) * 100) : 0;

  return (
    <div className="mx-auto w-full max-w-[1520px] px-4 py-5 sm:px-6 lg:px-8">
      <ParticleBurst active={particleActive} />

      {/* Top Classroom Control Bar */}
      <section className="mb-5 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-xs xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-base font-bold sm:text-lg tabular-nums">
          <div className="text-slate-800">
            잔여 타겟:{' '}
            <span className="font-display text-xl font-extrabold text-sky-600 sm:text-2xl">
              {remainingCount}명
            </span>
          </div>
          <span className="text-slate-300" aria-hidden="true">
            |
          </span>
          <div className="text-slate-800">
            검거 완료:{' '}
            <span className="font-display text-xl font-extrabold text-emerald-600 sm:text-2xl">
              {completedCount}명
            </span>
          </div>
          <span className="text-slate-300" aria-hidden="true">
            |
          </span>
          <div className="text-slate-700">
            총 데이터베이스:{' '}
            <span className="font-display text-xl font-extrabold text-slate-900 sm:text-2xl">
              {totalDb}명
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleScanNewTarget}
            disabled={isScanning}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-extrabold text-white transition-colors hover:bg-sky-700 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <ScanSearch className="h-4 w-4" />
            <span>새 타겟 스캔 (랜덤 추출)</span>
          </button>

          <button
            type="button"
            onClick={() => setShowCandidatesModal(true)}
            disabled={!currentTarget}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-sky-300 bg-sky-50 px-4 py-2.5 text-sm font-bold text-sky-900 transition-colors hover:bg-sky-100 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            <Users className="h-4 w-4 text-sky-600" />
            <span>현재 조건 후보자 명단 ({matchingCandidates.length}명)</span>
          </button>

          <button
            type="button"
            onClick={() => setShowSheetConfigModal(true)}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3.5 py-2.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
              isSheetConnected
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                : 'border-slate-300 bg-white text-slate-700 hover:border-sky-500 hover:text-sky-700'
            }`}
          >
            <Database className="h-3.5 w-3.5" />
            <span>{isSheetConnected ? '구글 시트 연동됨' : '구글 시트 연동'}</span>
          </button>

          {isSheetConnected && (
            <button
              type="button"
              onClick={onSyncFromSheet}
              disabled={syncing}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-sky-500 hover:text-sky-700 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
              <span>시트 새로고침</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleResetCompleted}
            disabled={completedCount === 0}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>출제 기록 초기화</span>
          </button>

          <button
            type="button"
            onClick={() => setShowResetDbConfirm(true)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700 transition-colors hover:bg-rose-100 whitespace-nowrap shrink-0"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>전체 DB 초기화</span>
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? '전체화면 종료' : '전자칠판 전체화면'}
            aria-label={isFullscreen ? '전체화면 종료' : '전자칠판 전체화면'}
            className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 transition-colors hover:border-sky-500 hover:text-sky-700 shrink-0"
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onLock}
            title="교사 콘솔 잠금"
            aria-label="교사 콘솔 잠금"
            className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 transition-colors hover:border-slate-400 hover:text-slate-900 shrink-0"
          >
            <Lock className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* Real-time Information Gain & AND Narrowing Analysis Bar */}
      <section className="mb-6 rounded-2xl border border-slate-200 bg-white px-6 py-4 shadow-xs">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <div className="text-base font-bold text-slate-900 sm:text-xl tabular-nums">
              공개된 단서 수:{' '}
              <span className="font-mono-tabular text-sky-600">
                {revealedClues.length} / 9개
              </span>
            </div>

            <span className="hidden text-slate-300 sm:inline" aria-hidden="true">
              ·
            </span>

            <div className="text-base font-bold text-slate-900 sm:text-xl tabular-nums">
              이론상 남은 용의자 후보 수:{' '}
              <span
                className={`font-mono-tabular text-2xl font-extrabold sm:text-3xl ${
                  isHighInfoGain
                    ? 'text-emerald-600'
                    : matchingCandidates.length <= 3 && currentTarget
                    ? 'text-sky-600'
                    : 'text-slate-900'
                }`}
              >
                {currentTarget ? `${matchingCandidates.length}명` : `${totalDb}명`}
              </span>
              {currentTarget && totalDb > 0 && (
                <span className="ml-2 text-sm font-medium text-slate-500">
                  (전체 대비 {candidateRatio}%)
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {lastDropInfo && (
              <div className="font-mono-tabular text-sm font-medium text-slate-600">
                직전 단서({lastDropInfo.featureLabel}):{' '}
                <span className="text-slate-500">{lastDropInfo.before}명</span> →{' '}
                <span className="font-bold text-sky-700">{lastDropInfo.after}명</span>
                {lastDropInfo.before > 0 && (
                  <span className="ml-1.5 font-bold text-emerald-700">
                    (-
                    {Math.round(
                      ((lastDropInfo.before - lastDropInfo.after) /
                        lastDropInfo.before) *
                        100
                    )}
                    %)
                  </span>
                )}
              </div>
            )}

            {isHighInfoGain && (
              <div
                role="status"
                className="inline-flex items-center gap-2 rounded-lg border border-emerald-400 bg-emerald-50 px-4 py-1.5 text-sm font-extrabold text-emerald-800 sm:text-base"
              >
                <Zap className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>⚡ 결정적 단서(High Information Gain) 포착!</span>
              </div>
            )}
          </div>
        </div>

        <div className="relative mt-3.5 h-3 w-full overflow-hidden rounded-full bg-slate-100">
          {isScanning ? (
            <div className="animate-scan-sweep h-full w-2/5 rounded-full bg-gradient-to-r from-transparent via-sky-500 to-transparent" />
          ) : (
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isHighInfoGain ? 'bg-emerald-500' : 'bg-sky-600'
              }`}
              style={{
                width: currentTarget
                  ? `${
                      matchingCandidates.length === 1
                        ? 100
                        : Math.max(5, 100 - candidateRatio)
                    }%`
                  : '0%',
              }}
            />
          )}
        </div>
      </section>

      {/* Main 9-Clue Matrix (3x3 Whiteboard-Scale 3D Flip Cards) */}
      {!currentTarget && !isScanning ? (
        <section className="mb-6 flex min-h-[430px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-sky-200 bg-sky-50 text-sky-600">
            <Crosshair className="h-8 w-8" />
          </div>
          <h2 className="font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {totalDb === 0
              ? '구글 시트에 등록된 학생 데이터가 아직 없습니다'
              : remainingCount === 0
              ? '모든 요원의 프로파일링이 완료되었습니다'
              : '추적할 용의자 타겟을 스캔하세요'}
          </h2>
          <p className="mt-2 max-w-xl text-base text-slate-600">
            {totalDb === 0
              ? '학생들이 [요원 등록] 탭에서 제출을 완료한 뒤 [시트 새로고침]을 눌러주세요.'
              : remainingCount === 0
              ? '출제 기록을 초기화하면 기존 데이터베이스를 유지한 채 다시 게임을 진행할 수 있습니다.'
              : '상단 [새 타겟 스캔] 버튼을 누르면 미출제 학생 1명이 무작위로 선정되며, 9개의 속성 카드를 클릭해 단서를 하나씩 공개할 수 있습니다.'}
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            {totalDb === 0 ? (
              <button
                type="button"
                onClick={onSyncFromSheet}
                className="inline-flex min-h-[52px] items-center gap-2.5 rounded-xl bg-sky-600 px-8 py-3.5 text-lg font-extrabold text-white transition-colors hover:bg-sky-700"
              >
                <RefreshCw className="h-5 w-5" />
                <span>구글 시트 새로고침</span>
              </button>
            ) : remainingCount > 0 ? (
              <button
                type="button"
                onClick={handleScanNewTarget}
                className="inline-flex min-h-[52px] items-center gap-2.5 rounded-xl bg-sky-600 px-8 py-3.5 text-lg font-extrabold text-white transition-colors hover:bg-sky-700"
              >
                <ScanSearch className="h-5 w-5" />
                <span>새 타겟 스캔 시작</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleResetCompleted}
                className="inline-flex min-h-[52px] items-center gap-2.5 rounded-xl bg-emerald-600 px-8 py-3.5 text-lg font-extrabold text-white transition-colors hover:bg-emerald-700"
              >
                <RefreshCw className="h-5 w-5" />
                <span>출제 기록만 초기화</span>
              </button>
            )}
          </div>
        </section>
      ) : (
        <section
          aria-label="9개 단서 프로파일링 매트릭스"
          className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
        >
          {CLUE_FEATURES.map((feature) => {
            const isRevealed = revealedClues.includes(feature.key);
            const rawValue = currentTarget
              ? formatClueValue(currentTarget, feature.key)
              : '';
            const singleMatchCount =
              isRevealed && currentTarget
                ? countSingleClueMatches(students, currentTarget, feature.key)
                : 0;

            return (
              <div
                key={feature.key}
                className="flip-scene min-h-[210px] xl:min-h-[235px]"
              >
                <button
                  type="button"
                  onClick={() => handleRevealClue(feature)}
                  disabled={isScanning || isRevealed}
                  aria-pressed={isRevealed}
                  className="group relative block h-full w-full rounded-2xl text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
                >
                  <div
                    className={`flip-card-inner ${isRevealed ? 'is-flipped' : ''}`}
                  >
                    {/* CARD FRONT (SEALED CLUE - CLEAN LIGHT CARD) */}
                    <div className="flip-face flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-sky-500 group-hover:shadow-md">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="font-mono-tabular font-bold text-sky-700">
                          {feature.indexLabel} · [{feature.dataType}]
                        </span>
                        <span className="text-xs font-medium text-slate-400">
                          비공개 단서
                        </span>
                      </div>

                      <div className="my-auto py-3">
                        <div className="font-display text-3xl font-extrabold tracking-tight text-slate-900 xl:text-4xl">
                          {feature.label}
                        </div>
                        <p className="mt-1.5 text-sm text-slate-500">
                          {feature.description}
                        </p>
                      </div>

                      <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-sm font-semibold text-sky-700">
                        <span className="inline-flex items-center gap-1.5">
                          <Eye className="h-4 w-4" />
                          <span>클릭하여 단서 공개</span>
                        </span>
                        <span className="font-mono-tabular text-xs text-slate-400">
                          TAP
                        </span>
                      </div>
                    </div>

                    {/* CARD BACK (REVEALED VALUE - ULTRA-HIGH-CONTRAST WHITEBOARD SCALE) */}
                    <div
                      className={`flip-face flip-face-back flex flex-col justify-between rounded-2xl border-2 p-6 shadow-sm ${
                        singleMatchCount === 1
                          ? 'border-emerald-500 bg-emerald-50/70'
                          : 'border-sky-600 bg-sky-50/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-sm font-bold">
                        <span
                          className={
                            singleMatchCount === 1
                              ? 'text-emerald-800'
                              : 'text-sky-800'
                          }
                        >
                          [{feature.dataType}] {feature.label}
                        </span>
                        <span className="font-mono-tabular text-xs text-slate-600">
                          단독 일치 {singleMatchCount}명
                        </span>
                      </div>

                      <div className="my-auto flex items-center py-2">
                        <div
                          className={`w-full text-slate-950 ${getValueTypographyClass(
                            feature.key,
                            rawValue
                          )}`}
                        >
                          {rawValue}
                        </div>
                      </div>

                      <div className="flex items-center justify-between border-t border-slate-200/80 pt-2.5 text-xs">
                        <span className="font-medium text-slate-600">
                          {singleMatchCount === 1
                            ? '⚡ 단독 식별 가능 속성'
                            : `전체 ${totalDb}명 중 ${singleMatchCount}명 보유`}
                        </span>
                        <span
                          className={`font-mono-tabular font-bold ${
                            singleMatchCount === 1
                              ? 'text-emerald-700'
                              : 'text-sky-700'
                          }`}
                        >
                          공개 완료
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              </div>
            );
          })}
        </section>
      )}

      {/* Bottom Target Identification Panel */}
      <section
        key={glitchTick}
        className={`rounded-2xl border bg-white p-5 shadow-xs sm:p-6 ${
          mismatchMessage
            ? 'animate-glitch border-rose-500'
            : 'border-slate-200'
        }`}
      >
        <form
          onSubmit={handleGuessSubmit}
          className="flex flex-col gap-4 lg:flex-row lg:items-center"
        >
          <div className="shrink-0">
            <h2 className="font-display text-lg font-extrabold text-slate-900 sm:text-xl">
              타겟 특정 (정답 판별)
            </h2>
            <p className="text-xs text-slate-500">
              추리한 학생 이름을 입력하고 Enter 키 또는 확정 버튼을 누르세요.
            </p>
          </div>

          <div className="flex flex-1 flex-col gap-3 sm:flex-row">
            <input
              ref={guessInputRef}
              type="text"
              value={guessInput}
              onChange={(e) => {
                setGuessInput(e.target.value);
                if (mismatchMessage) setMismatchMessage(null);
              }}
              disabled={!currentTarget || isScanning}
              placeholder={
                currentTarget
                  ? '용의자 이름 입력 (예: 김민준)'
                  : '먼저 상단에서 [새 타겟 스캔]을 눌러주세요'
              }
              autoComplete="off"
              className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-5 py-3.5 text-xl font-bold text-slate-900 placeholder-slate-400 focus:border-sky-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-100 disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!currentTarget || isScanning}
              className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-8 py-3.5 text-lg font-extrabold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <CheckCircle2 className="h-5 w-5" />
              <span>프로파일 확정</span>
            </button>
          </div>
        </form>

        {mismatchMessage && (
          <div
            role="alert"
            className="mt-4 flex items-center gap-3 rounded-xl border border-rose-300 bg-rose-50 px-5 py-3.5 text-base font-bold text-rose-800 sm:text-lg"
          >
            <AlertTriangle className="h-5 w-5 shrink-0 text-rose-600" />
            <span>{mismatchMessage}</span>
          </div>
        )}
      </section>

      {showSheetConfigModal && (
        <SheetConfigModal
          onSaved={onSyncFromSheet}
          onClose={() => setShowSheetConfigModal(false)}
        />
      )}

      {showCandidatesModal && currentTarget && (
        <CandidateListModal
          currentTarget={currentTarget}
          revealedClues={revealedClues}
          matchingCandidates={matchingCandidates}
          completedStudents={completedStudents}
          onSelectName={(name) => {
            setGuessInput(name);
            setMismatchMessage(null);
            setShowCandidatesModal(false);
            guessInputRef.current?.focus();
          }}
          onClose={() => setShowCandidatesModal(false)}
        />
      )}

      {captureResult && (
        <CaptureSuccessModal
          target={captureResult.target}
          cluesUsed={captureResult.cluesUsed}
          remainingCount={remainingCount}
          onNext={handleCloseCaptureAndNext}
          onClose={() => setCaptureResult(null)}
        />
      )}

      {showAllClearModal && (
        <AllClearModal
          totalDb={totalDb}
          onResetCompleted={handleResetCompleted}
          onClose={() => setShowAllClearModal(false)}
        />
      )}

      {showResetDbConfirm && (
        <ResetDbConfirmModal
          isSheetConnected={isSheetConnected}
          onConfirm={handleConfirmResetAllDb}
          onCancel={() => setShowResetDbConfirm(false)}
        />
      )}
    </div>
  );
}
