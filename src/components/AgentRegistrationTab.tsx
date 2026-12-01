import { useState, type FormEvent } from 'react';
import { CheckCircle2, AlertTriangle, RotateCcw, Send } from 'lucide-react';
import {
  COMMUTE_OPTIONS,
  FAVORITE_GAME_OPTIONS,
  FAVORITE_SUBJECT_OPTIONS,
  LUNCH_ACTIVITY_OPTIONS,
  MBTI_OPTIONS,
  type StudentProfile,
} from '../types/profiler';

interface AgentRegistrationTabProps {
  totalCount: number;
  isSheetConnected: boolean;
  onRegister: (
    student: Omit<StudentProfile, 'id' | 'createdAt'>
  ) => Promise<{ updated: boolean; source: 'sheet' | 'local' }>;
}

interface FormState {
  name: string;
  lunchActivity: string;
  favoriteGame: string;
  commute: string;
  favoriteSubject: string;
  wakeTime: string;
  shoeSize: string;
  mbti: string;
  favoriteSnack: string;
  statusMessage: string;
}

const INITIAL_FORM: FormState = {
  name: '',
  lunchActivity: '',
  favoriteGame: '',
  commute: '',
  favoriteSubject: '',
  wakeTime: '07:30',
  shoeSize: '',
  mbti: '',
  favoriteSnack: '',
  statusMessage: '',
};

const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function AgentRegistrationTab({
  totalCount,
  isSheetConnected,
  onRegister,
}: AgentRegistrationTabProps) {
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const updateField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    if (successNotice) setSuccessNotice(null);
    if (submitError) setSubmitError(null);
  };

  const validate = (): boolean => {
    const nextErrors: Partial<Record<keyof FormState, string>> = {};

    if (!form.name.trim() || form.name.trim().length < 2) {
      nextErrors.name = '이름을 2글자 이상 입력해주세요.';
    }
    if (!form.lunchActivity) {
      nextErrors.lunchActivity = '점심시간 활동을 선택해주세요.';
    }
    if (!form.favoriteGame) {
      nextErrors.favoriteGame = '최애 게임 장르를 선택해주세요.';
    }
    if (!form.commute) {
      nextErrors.commute = '통학 수단을 선택해주세요.';
    }
    if (!form.favoriteSubject) {
      nextErrors.favoriteSubject = '선호 과목 계열을 선택해주세요.';
    }
    if (!TIME_REGEX.test(form.wakeTime.trim())) {
      nextErrors.wakeTime = '기상시간을 HH:MM 형식(예: 07:25)으로 입력해주세요.';
    }
    const parsedShoe = Number(form.shoeSize);
    if (
      !form.shoeSize.trim() ||
      !Number.isInteger(parsedShoe) ||
      parsedShoe < 210 ||
      parsedShoe > 330
    ) {
      nextErrors.shoeSize = '발사이즈는 210~330 사이의 정수(mm)로 입력해주세요.';
    }
    if (!form.mbti) {
      nextErrors.mbti = 'MBTI 유형을 선택해주세요.';
    }
    if (!form.favoriteSnack.trim()) {
      nextErrors.favoriteSnack = '최애 야식을 입력해주세요.';
    }
    if (!form.statusMessage.trim() || form.statusMessage.trim().length < 3) {
      nextErrors.statusMessage = '나를 표현하는 한 줄 상태메시지를 3자 이상 입력해주세요.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    setSubmitError(null);
    try {
      const { updated, source } = await onRegister({
        name: form.name.trim(),
        lunchActivity: form.lunchActivity,
        favoriteGame: form.favoriteGame,
        commute: form.commute,
        favoriteSubject: form.favoriteSubject,
        wakeTime: form.wakeTime.trim(),
        shoeSize: Number(form.shoeSize),
        mbti: form.mbti,
        favoriteSnack: form.favoriteSnack.trim(),
        statusMessage: form.statusMessage.trim(),
      });

      setForm(INITIAL_FORM);
      setErrors({});
      const destLabel =
        source === 'sheet' ? '구글 시트 중앙 데이터베이스' : '중앙 서버';
      setSuccessNotice(
        updated
          ? `데이터 패킷이 ${destLabel}에 암호화 적재되었습니다. (기존 동일 이름 정보 갱신 완료)`
          : `데이터 패킷이 ${destLabel}에 암호화 적재되었습니다.`
      );
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : '데이터 전송 중 오류가 발생했습니다. 네트워크 상태를 확인해주세요.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const completedFieldCount = [
    form.name.trim().length >= 2,
    Boolean(form.lunchActivity),
    Boolean(form.favoriteGame),
    Boolean(form.commute),
    Boolean(form.favoriteSubject),
    TIME_REGEX.test(form.wakeTime.trim()),
    Number.isInteger(Number(form.shoeSize)) &&
      Number(form.shoeSize) >= 210 &&
      Number(form.shoeSize) <= 330,
    Boolean(form.mbti),
    Boolean(form.favoriteSnack.trim()),
    form.statusMessage.trim().length >= 3,
  ].filter(Boolean).length;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-3 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wide text-sky-700">
            데이터 수집 및 구조화 · {isSheetConnected ? '고정 구글 시트 연동' : '로컬 저장 모드'} · 현재 등록 요원 {totalCount}명
          </p>
          <h1 className="font-display mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            요원 프로파일 등록
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            범주형·수치형·비정형 데이터를 형식에 맞춰 입력하면 학급 데이터베이스에 하나의 레코드(Row)로 저장됩니다.
          </p>
        </div>
        <div className="font-mono-tabular text-sm font-medium text-slate-600">
          입력 완성도 <span className="font-bold text-sky-700">{completedFieldCount}</span> / 10 항목
        </div>
      </div>

      {successNotice && (
        <div
          role="status"
          className="mb-6 flex items-center gap-3 rounded-xl border border-emerald-300 bg-emerald-50 px-5 py-4 text-emerald-900"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          <div className="text-sm font-semibold">{successNotice}</div>
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          className="mb-6 flex items-center gap-3 rounded-xl border border-rose-300 bg-rose-50 px-5 py-4 text-rose-900"
        >
          <AlertTriangle className="h-5 w-5 shrink-0 text-rose-600" />
          <div className="text-sm font-semibold">{submitError}</div>
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Main Registration Form */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 lg:col-span-8"
        >
          <div className="space-y-7">
            {/* Row 1: Name & MBTI */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="agent-name"
                  className="mb-2 flex items-baseline justify-between text-sm font-bold text-slate-900"
                >
                  <span>01. 이름</span>
                  <span className="text-xs font-normal text-slate-500">
                    정답 판별 키 · 문자열
                  </span>
                </label>
                <input
                  id="agent-name"
                  type="text"
                  value={form.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  placeholder="실명 입력 (예: 김민준)"
                  autoComplete="off"
                  className={`w-full rounded-lg border bg-white px-4 py-3 text-base text-slate-900 placeholder-slate-400 transition-colors focus:outline-none focus:ring-2 ${
                    errors.name
                      ? 'border-rose-500 focus:ring-rose-200'
                      : 'border-slate-300 focus:border-sky-600 focus:ring-sky-100'
                  }`}
                />
                {errors.name && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>{errors.name}</span>
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="agent-mbti"
                  className="mb-2 flex items-baseline justify-between text-sm font-bold text-slate-900"
                >
                  <span>08. MBTI</span>
                  <span className="text-xs font-normal text-slate-500">
                    범주형 · 16개 유형
                  </span>
                </label>
                <select
                  id="agent-mbti"
                  value={form.mbti}
                  onChange={(e) => updateField('mbti', e.target.value)}
                  className={`w-full rounded-lg border bg-white px-4 py-3 text-base text-slate-900 transition-colors focus:outline-none focus:ring-2 ${
                    errors.mbti
                      ? 'border-rose-500 focus:ring-rose-200'
                      : 'border-slate-300 focus:border-sky-600 focus:ring-sky-100'
                  }`}
                >
                  <option value="">MBTI 유형 선택</option>
                  {MBTI_OPTIONS.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
                {errors.mbti && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>{errors.mbti}</span>
                  </p>
                )}
              </div>
            </div>

            {/* Categorical Button Groups */}
            <div>
              <div className="mb-2.5 flex items-baseline justify-between">
                <span className="text-sm font-bold text-slate-900">
                  02. 점심시간활동
                </span>
                <span className="text-xs text-slate-500">범주형 · 단일 선택</span>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {LUNCH_ACTIVITY_OPTIONS.map((option) => {
                  const selected = form.lunchActivity === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => updateField('lunchActivity', option)}
                      className={`min-h-[44px] rounded-lg border px-4 py-2.5 text-left text-sm font-semibold transition-colors ${
                        selected
                          ? 'border-sky-600 bg-sky-50 text-sky-900'
                          : 'border-slate-300 bg-slate-50/70 text-slate-700 hover:border-slate-400 hover:bg-white hover:text-slate-900'
                      }`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
              {errors.lunchActivity && (
                <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>{errors.lunchActivity}</span>
                </p>
              )}
            </div>

            <div>
              <div className="mb-2.5 flex items-baseline justify-between">
                <span className="text-sm font-bold text-slate-900">
                  03. 최애게임장르
                </span>
                <span className="text-xs text-slate-500">범주형 · 단일 선택</span>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {FAVORITE_GAME_OPTIONS.map((option) => {
                  const selected = form.favoriteGame === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => updateField('favoriteGame', option)}
                      className={`min-h-[44px] rounded-lg border px-4 py-2.5 text-left text-sm font-semibold transition-colors ${
                        selected
                          ? 'border-sky-600 bg-sky-50 text-sky-900'
                          : 'border-slate-300 bg-slate-50/70 text-slate-700 hover:border-slate-400 hover:bg-white hover:text-slate-900'
                      }`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
              {errors.favoriteGame && (
                <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>{errors.favoriteGame}</span>
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <div className="mb-2.5 flex items-baseline justify-between">
                  <span className="text-sm font-bold text-slate-900">
                    04. 통학수단
                  </span>
                  <span className="text-xs text-slate-500">범주형</span>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {COMMUTE_OPTIONS.map((option) => {
                    const selected = form.commute === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => updateField('commute', option)}
                        className={`min-h-[42px] rounded-lg border px-4 py-2 text-left text-sm font-semibold transition-colors ${
                          selected
                            ? 'border-sky-600 bg-sky-50 text-sky-900'
                            : 'border-slate-300 bg-slate-50/70 text-slate-700 hover:border-slate-400 hover:bg-white hover:text-slate-900'
                        }`}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
                {errors.commute && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>{errors.commute}</span>
                  </p>
                )}
              </div>

              <div>
                <div className="mb-2.5 flex items-baseline justify-between">
                  <span className="text-sm font-bold text-slate-900">
                    05. 선호과목계열
                  </span>
                  <span className="text-xs text-slate-500">범주형</span>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {FAVORITE_SUBJECT_OPTIONS.map((option) => {
                    const selected = form.favoriteSubject === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => updateField('favoriteSubject', option)}
                        className={`min-h-[42px] rounded-lg border px-4 py-2 text-left text-sm font-semibold transition-colors ${
                          selected
                            ? 'border-sky-600 bg-sky-50 text-sky-900'
                            : 'border-slate-300 bg-slate-50/70 text-slate-700 hover:border-slate-400 hover:bg-white hover:text-slate-900'
                        }`}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
                {errors.favoriteSubject && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>{errors.favoriteSubject}</span>
                  </p>
                )}
              </div>
            </div>

            {/* Numerical Inputs */}
            <div className="grid grid-cols-1 gap-6 border-t border-slate-200 pt-6 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="agent-wake"
                  className="mb-2 flex items-baseline justify-between text-sm font-bold text-slate-900"
                >
                  <span>06. 기상시간</span>
                  <span className="text-xs font-normal text-slate-500">
                    수치형 · HH:MM 형식
                  </span>
                </label>
                <input
                  id="agent-wake"
                  type="time"
                  value={form.wakeTime}
                  onChange={(e) => updateField('wakeTime', e.target.value)}
                  className={`font-mono-tabular w-full rounded-lg border bg-white px-4 py-3 text-base text-slate-900 transition-colors focus:outline-none focus:ring-2 ${
                    errors.wakeTime
                      ? 'border-rose-500 focus:ring-rose-200'
                      : 'border-slate-300 focus:border-sky-600 focus:ring-sky-100'
                  }`}
                />
                {errors.wakeTime && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>{errors.wakeTime}</span>
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="agent-shoe"
                  className="mb-2 flex items-baseline justify-between text-sm font-bold text-slate-900"
                >
                  <span>07. 발사이즈</span>
                  <span className="text-xs font-normal text-slate-500">
                    수치형 · 숫자만 입력 (mm)
                  </span>
                </label>
                <div className="relative">
                  <input
                    id="agent-shoe"
                    type="number"
                    inputMode="numeric"
                    min={210}
                    max={330}
                    step={5}
                    value={form.shoeSize}
                    onChange={(e) =>
                      updateField('shoeSize', e.target.value.replace(/[^0-9]/g, ''))
                    }
                    placeholder="예: 275"
                    className={`font-mono-tabular w-full rounded-lg border bg-white px-4 py-3 pr-14 text-base text-slate-900 placeholder-slate-400 transition-colors focus:outline-none focus:ring-2 ${
                      errors.shoeSize
                        ? 'border-rose-500 focus:ring-rose-200'
                        : 'border-slate-300 focus:border-sky-600 focus:ring-sky-100'
                    }`}
                  />
                  <span className="font-mono-tabular pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-slate-500">
                    mm
                  </span>
                </div>
                {errors.shoeSize && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>{errors.shoeSize}</span>
                  </p>
                )}
              </div>
            </div>

            {/* Short & Unstructured Text */}
            <div className="grid grid-cols-1 gap-6 border-t border-slate-200 pt-6 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="agent-snack"
                  className="mb-2 flex items-baseline justify-between text-sm font-bold text-slate-900"
                >
                  <span>09. 최애야식</span>
                  <span className="text-xs font-normal text-slate-500">
                    단답 텍스트
                  </span>
                </label>
                <input
                  id="agent-snack"
                  type="text"
                  maxLength={20}
                  value={form.favoriteSnack}
                  onChange={(e) => updateField('favoriteSnack', e.target.value)}
                  placeholder="예: 제육볶음, 마라탕, 치킨"
                  className={`w-full rounded-lg border bg-white px-4 py-3 text-base text-slate-900 placeholder-slate-400 transition-colors focus:outline-none focus:ring-2 ${
                    errors.favoriteSnack
                      ? 'border-rose-500 focus:ring-rose-200'
                      : 'border-slate-300 focus:border-sky-600 focus:ring-sky-100'
                  }`}
                />
                {errors.favoriteSnack && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>{errors.favoriteSnack}</span>
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="agent-status"
                  className="mb-2 flex items-baseline justify-between text-sm font-bold text-slate-900"
                >
                  <span>10. 상태메시지</span>
                  <span className="font-mono-tabular text-xs font-normal text-slate-500">
                    비정형 텍스트 · {form.statusMessage.length}/50자
                  </span>
                </label>
                <input
                  id="agent-status"
                  type="text"
                  maxLength={50}
                  value={form.statusMessage}
                  onChange={(e) => updateField('statusMessage', e.target.value)}
                  placeholder="나를 표현하는 한 줄 좌우명 또는 TMI"
                  className={`w-full rounded-lg border bg-white px-4 py-3 text-base text-slate-900 placeholder-slate-400 transition-colors focus:outline-none focus:ring-2 ${
                    errors.statusMessage
                      ? 'border-rose-500 focus:ring-rose-200'
                      : 'border-slate-300 focus:border-sky-600 focus:ring-sky-100'
                  }`}
                />
                {errors.statusMessage && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>{errors.statusMessage}</span>
                  </p>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 pt-6">
              <button
                type="button"
                onClick={() => {
                  setForm(INITIAL_FORM);
                  setErrors({});
                  setSuccessNotice(null);
                  setSubmitError(null);
                }}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-4 w-4" />
                <span>입력 초기화</span>
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-sky-600 px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-sky-700 disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <Send className="h-4 w-4" />
                <span>{submitting ? '전송 중...' : '요원 데이터 등록'}</span>
              </button>
            </div>
          </div>
        </form>

        {/* Right Side: Live Structured Data Packet Preview */}
        <aside className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="font-display text-base font-bold text-slate-900">
              실시간 정형 데이터 패킷 미리보기
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              입력한 값이 구글 시트의 10개 컬럼(열)으로 어떻게 구조화되는지 확인해보세요.
            </p>

            <dl className="mt-5 divide-y divide-slate-100 text-sm">
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-slate-500">이름 (Key)</dt>
                <dd className="truncate font-bold text-slate-900">
                  {form.name.trim() || '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-slate-500">점심시간활동</dt>
                <dd className="truncate font-medium text-sky-700">
                  {form.lunchActivity || '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-slate-500">최애게임장르</dt>
                <dd className="truncate font-medium text-sky-700">
                  {form.favoriteGame || '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-slate-500">통학수단</dt>
                <dd className="truncate font-medium text-sky-700">
                  {form.commute || '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-slate-500">선호과목계열</dt>
                <dd className="truncate font-medium text-sky-700">
                  {form.favoriteSubject || '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-slate-500">기상시간</dt>
                <dd className="font-mono-tabular font-semibold text-emerald-700">
                  {form.wakeTime || '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-slate-500">발사이즈</dt>
                <dd className="font-mono-tabular font-semibold text-emerald-700">
                  {form.shoeSize ? `${form.shoeSize}mm` : '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-slate-500">MBTI</dt>
                <dd className="font-mono-tabular font-bold text-sky-700">
                  {form.mbti || '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-slate-500">최애야식</dt>
                <dd className="truncate font-medium text-slate-800">
                  {form.favoriteSnack.trim() || '—'}
                </dd>
              </div>
              <div className="flex flex-col gap-1 py-2.5">
                <dt className="text-slate-500">상태메시지 (비정형)</dt>
                <dd className="text-xs leading-relaxed text-slate-700">
                  {form.statusMessage.trim() || '—'}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h3 className="text-sm font-bold text-slate-900">데이터 유형 안내</h3>
            <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-600">
              <li>
                <span className="font-bold text-sky-700">범주형 데이터</span>: 정해진 선택지 중 하나를 고르는 속성으로 다중 조건(AND) 필터링의 기본이 됩니다.
              </li>
              <li>
                <span className="font-bold text-emerald-700">수치형 데이터</span>: 시간이나 크기처럼 숫자로 표현되어 정밀하게 대상을 좁혀줍니다.
              </li>
              <li>
                <span className="font-bold text-slate-900">비정형 데이터</span>: 자유 문장 형태로 정보 이득(변별력)이 매우 높습니다.
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
