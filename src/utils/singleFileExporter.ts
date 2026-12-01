import type { StudentProfile } from '../types/profiler';

/**
 * Generates a 100% standalone GitHub Pages-ready index.html (bright classroom light mode)
 * with Fixed Google Sheets (Apps Script Web App URL) fetch integration baked right in.
 */
export function buildStandaloneHtml(
  initialStudents: StudentProfile[],
  fixedGasWebAppUrl = ''
): string {
  const safeJson = JSON.stringify(initialStudents, null, 2).replace(
    /<\//g,
    '<\\/'
  );
  const safeUrl = JSON.stringify(fixedGasWebAppUrl.trim());

  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>DATA PROFILER: 용의자 추적 프로토콜</title>
  <style>
    :root {
      --bg: #F8FAFC;
      --surface: #FFFFFF;
      --surface-soft: #F1F5F9;
      --border: #CBD5E1;
      --border-soft: #E2E8F0;
      --text: #0F172A;
      --muted: #475569;
      --azure: #0284C7;
      --azure-soft: #E0F2FE;
      --emerald: #059669;
      --emerald-soft: #ECFDF5;
      --coral: #E11D48;
      --coral-soft: #FFF1F2;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: 'Pretendard', 'Noto Sans KR', system-ui, -apple-system, sans-serif;
      background: var(--bg);
      color: var(--text);
      min-height: 100vh;
    }
    .topbar {
      position: sticky; top: 0; z-index: 30;
      display: flex; align-items: center; justify-content: space-between; gap: 20px;
      padding: 14px 28px;
      background: rgba(255, 255, 255, 0.96);
      border-bottom: 1px solid var(--border-soft);
      backdrop-filter: blur(8px);
    }
    .brand { font-size: 1.25rem; font-weight: 800; letter-spacing: -0.02em; white-space: nowrap; color: var(--text); }
    .nav { display: flex; gap: 12px; flex-wrap: wrap; }
    .nav button {
      background: transparent; color: var(--muted); border: none; border-bottom: 2px solid transparent;
      padding: 8px 6px; font-size: 0.95rem; font-weight: 700;
      cursor: pointer; white-space: nowrap; transition: 0.15s ease;
    }
    .nav button:hover { color: var(--text); }
    .nav button.active { color: var(--azure); border-bottom-color: var(--azure); }
    .container { max-width: 1440px; margin: 0 auto; padding: 24px; }
    .panel {
      background: var(--surface); border: 1px solid var(--border-soft);
      border-radius: 16px; padding: 22px; margin-bottom: 18px;
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
    }
    .hidden { display: none !important; }
    h1, h2, h3 { margin: 0; }
    .muted { color: var(--muted); font-size: 0.9rem; }
    .btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 6px;
      border-radius: 10px; padding: 11px 18px; font-weight: 700; font-size: 0.92rem;
      border: 1px solid var(--border); background: var(--surface); color: var(--text);
      cursor: pointer; white-space: nowrap; transition: 0.15s ease;
    }
    .btn:hover:not(:disabled) { border-color: var(--azure); color: var(--azure); background: #F0F9FF; }
    .btn:disabled { opacity: 0.4; cursor: not-allowed; }
    .btn-azure { background: var(--azure); color: #FFFFFF; border-color: var(--azure); }
    .btn-azure:hover:not(:disabled) { background: #0369A1; color: #FFFFFF; }
    .btn-emerald { background: var(--emerald); color: #FFFFFF; border-color: var(--emerald); }
    .btn-emerald:hover:not(:disabled) { background: #047857; color: #FFFFFF; }
    .btn-coral { background: var(--coral-soft); color: var(--coral); border-color: #FDA4AF; }
    .btn-coral:hover:not(:disabled) { background: #FFE4E6; color: #BE123C; border-color: var(--coral); }
    .form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 18px; }
    .field label { display: flex; justify-content: space-between; font-weight: 700; font-size: 0.9rem; margin-bottom: 8px; color: var(--text); }
    .field input, .field select {
      width: 100%; background: var(--surface); color: var(--text); border: 1px solid var(--border);
      border-radius: 10px; padding: 12px 14px; font-size: 1rem;
    }
    .field input:focus, .field select:focus { outline: none; border-color: var(--azure); box-shadow: 0 0 0 3px rgba(2,132,199,0.12); }
    .opt-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 8px; }
    .opt-btn {
      text-align: left; padding: 11px 14px; border-radius: 10px; background: var(--bg);
      color: #334155; border: 1px solid var(--border); font-weight: 600; cursor: pointer;
    }
    .opt-btn.selected { border-color: var(--azure); background: var(--azure-soft); color: #0C4A6E; font-weight: 700; }
    .notice {
      padding: 14px 18px; border-radius: 12px; font-weight: 700; margin-bottom: 16px;
      border: 1px solid #6EE7B7; background: var(--emerald-soft); color: #065F46;
    }
    .notice-err {
      border-color: #FDA4AF; background: var(--coral-soft); color: #9F1239;
    }
    .progress-track { height: 12px; border-radius: 999px; background: var(--surface-soft); overflow: hidden; margin-top: 12px; }
    .progress-fill { height: 100%; background: var(--azure); transition: width 0.35s ease; }
    .progress-fill.emerald { background: var(--emerald); }
    .clue-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; margin-bottom: 18px; }
    @media (max-width: 1024px) { .clue-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (max-width: 640px) { .clue-grid { grid-template-columns: 1fr; } }
    .flip-scene { perspective: 1400px; min-height: 225px; }
    .flip-inner {
      position: relative; width: 100%; height: 100%; min-height: 225px;
      transform-style: preserve-3d; transition: transform 0.6s cubic-bezier(0.16, 1, 0.3, 1);
      cursor: pointer;
    }
    .flip-inner.flipped { transform: rotateY(180deg); cursor: default; }
    .flip-face {
      position: absolute; inset: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden;
      border-radius: 16px; padding: 22px; display: flex; flex-direction: column; justify-content: space-between;
      border: 1px solid var(--border-soft); background: var(--surface);
      box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);
    }
    .flip-inner:not(.flipped):hover .flip-face { border-color: var(--azure); }
    .flip-back { transform: rotateY(180deg); background: #F0F9FF; border: 2px solid var(--azure); }
    .flip-back.unique { background: var(--emerald-soft); border-color: var(--emerald); }
    .clue-val { font-size: clamp(2.1rem, 3.1vw, 3.3rem); font-weight: 800; line-height: 1.15; word-break: keep-all; color: #020617; }
    .clue-val.long { font-size: clamp(1.45rem, 2vw, 2.1rem); line-height: 1.3; }
    .modal-bg {
      position: fixed; inset: 0; z-index: 50; background: rgba(15, 23, 42, 0.48);
      display: flex; align-items: center; justify-content: center; padding: 20px; backdrop-filter: blur(3px);
    }
    .modal-box {
      width: 100%; max-width: 760px; max-height: 85vh; overflow-y: auto;
      background: var(--surface); border: 1px solid var(--border-soft); border-radius: 18px; padding: 28px;
      box-shadow: 0 20px 45px rgba(15, 23, 42, 0.18);
    }
    .cand-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; margin-top: 16px; }
    .cand-btn {
      padding: 14px; border-radius: 12px; border: 1px solid var(--border); background: var(--surface);
      color: var(--text); font-size: 1.35rem; font-weight: 800; cursor: pointer; text-align: left;
    }
    .cand-btn:hover { border-color: var(--azure); background: #F0F9FF; }
    .high-ig {
      display: inline-flex; align-items: center; gap: 8px; padding: 8px 14px; border-radius: 10px;
      border: 1px solid #34D399; background: var(--emerald-soft); color: #065F46; font-weight: 800;
    }
    @keyframes glitch {
      0%,100% { transform: translate(0); }
      20% { transform: translate(-7px, 1px) skewX(-2deg); }
      40% { transform: translate(7px, -1px) skewX(2deg); }
      60% { transform: translate(-4px, 0); }
      80% { transform: translate(4px, 0); }
    }
    .glitch { animation: glitch 0.45s ease; border-color: var(--coral) !important; }
    #fxCanvas { position: fixed; inset: 0; pointer-events: none; z-index: 60; }
  </style>
</head>
<body>
  <canvas id="fxCanvas"></canvas>

  <header class="topbar">
    <div class="brand">DATA PROFILER</div>
    <nav class="nav">
      <button id="tab-register" class="active" onclick="switchTab('register')">요원 등록 (학생 입력)</button>
      <button id="tab-profiling" onclick="switchTab('profiling')">프로파일링 추적 (교사용)</button>
    </nav>
    <div class="muted" id="topCount" style="font-variant-numeric: tabular-nums; font-weight: 600;"></div>
  </header>

  <main class="container">
    <!-- TAB 1: 요원 등록 -->
    <section id="view-register" style="max-width: 920px; margin: 0 auto;">
      <div style="margin-bottom:18px;">
        <h1 style="font-size:1.75rem; font-weight:800;">요원 프로파일 등록</h1>
        <p class="muted" style="margin-top:6px;">범주형·수치형·비정형 데이터를 정확히 입력하면 학급 데이터베이스에 저장됩니다.</p>
      </div>
      <div id="reg-notice" class="notice hidden"></div>
      <form id="reg-form" class="panel" onsubmit="handleRegister(event)">
        <div class="form-grid" style="margin-bottom:18px;">
          <div class="field">
            <label><span>01. 이름</span><span class="muted">정답 판별 키</span></label>
            <input id="f-name" required placeholder="실명 입력 (예: 김민준)" autocomplete="off" />
          </div>
          <div class="field">
            <label><span>08. MBTI</span><span class="muted">범주형 · 16종</span></label>
            <select id="f-mbti" required></select>
          </div>
        </div>

        <div class="field" style="margin-bottom:18px;">
          <label><span>02. 점심시간활동</span><span class="muted">범주형</span></label>
          <div id="opt-lunch" class="opt-grid"></div>
        </div>
        <div class="field" style="margin-bottom:18px;">
          <label><span>03. 최애게임장르</span><span class="muted">범주형</span></label>
          <div id="opt-game" class="opt-grid"></div>
        </div>
        <div class="form-grid" style="margin-bottom:18px;">
          <div class="field">
            <label><span>04. 통학수단</span><span class="muted">범주형</span></label>
            <div id="opt-commute" class="opt-grid"></div>
          </div>
          <div class="field">
            <label><span>05. 선호과목계열</span><span class="muted">범주형</span></label>
            <div id="opt-subject" class="opt-grid"></div>
          </div>
        </div>
        <div class="form-grid" style="margin-bottom:18px;">
          <div class="field">
            <label><span>06. 기상시간</span><span class="muted">수치형 · HH:MM</span></label>
            <input id="f-wake" type="time" value="07:30" required />
          </div>
          <div class="field">
            <label><span>07. 발사이즈 (mm)</span><span class="muted">수치형 · 정수</span></label>
            <input id="f-shoe" type="number" min="210" max="330" step="5" required placeholder="예: 275" />
          </div>
          <div class="field">
            <label><span>09. 최애야식</span><span class="muted">단답 텍스트</span></label>
            <input id="f-snack" required placeholder="예: 제육볶음, 마라탕, 치킨" />
          </div>
          <div class="field">
            <label><span>10. 상태메시지</span><span class="muted">비정형 텍스트</span></label>
            <input id="f-status" required maxlength="50" placeholder="나를 표현하는 한 줄 좌우명 또는 TMI" />
          </div>
        </div>
        <div style="display:flex; justify-content:flex-end; gap:10px;">
          <button type="button" class="btn" onclick="resetRegForm()">초기화</button>
          <button id="btn-submit" type="submit" class="btn btn-azure">요원 데이터 등록</button>
        </div>
      </form>
    </section>

    <!-- TAB 2: 프로파일링 추적 (교사용) -->
    <section id="view-profiling" class="hidden">
      <div id="pin-gate" class="panel" style="max-width:420px; margin:60px auto; text-align:center;">
        <h2 style="font-size:1.4rem; margin-bottom:8px;">교사 프로파일링 콘솔 인증</h2>
        <p class="muted" style="margin-bottom:18px;">비밀번호를 입력하세요 (기본값: 1234)</p>
        <form onsubmit="checkPin(event)">
          <input id="pin-input" type="password" inputmode="numeric" placeholder="••••"
            style="width:100%; text-align:center; font-size:1.8rem; letter-spacing:0.4em; padding:12px; border-radius:10px; background:var(--bg); color:var(--text); border:1px solid var(--border); margin-bottom:12px;" />
          <div id="pin-err" class="notice notice-err hidden" style="font-size:0.85rem;">비밀번호가 일치하지 않습니다.</div>
          <button type="submit" class="btn btn-azure" style="width:100%; padding:13px;">인증 및 진입</button>
        </form>
      </div>

      <div id="teacher-console" class="hidden">
        <div class="panel" style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:14px;">
          <div id="status-board" style="font-size:1.2rem; font-weight:800; font-variant-numeric:tabular-nums;"></div>
          <div style="display:flex; flex-wrap:wrap; gap:8px;">
            <button class="btn btn-azure" onclick="scanNewTarget()">새 타겟 스캔 (랜덤 추출)</button>
            <button id="btn-cands" class="btn" onclick="openCandidatesModal()" disabled>현재 조건 후보자 명단</button>
            <button id="btn-sync" class="btn hidden" onclick="syncFromBackend()">시트 새로고침</button>
            <button class="btn" onclick="resetCompletedOnly()">출제 기록만 초기화</button>
            <button class="btn btn-coral" onclick="openResetDbModal()">전체 DB 초기화</button>
          </div>
        </div>

        <div class="panel">
          <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:12px;">
            <div id="analysis-summary" style="font-size:1.25rem; font-weight:800; font-variant-numeric:tabular-nums;"></div>
            <div id="high-ig-badge" class="high-ig hidden">⚡ 결정적 단서(High Information Gain) 포착!</div>
          </div>
          <div class="progress-track"><div id="scan-bar" class="progress-fill" style="width:0%"></div></div>
        </div>

        <div id="clue-matrix" class="clue-grid"></div>

        <div id="answer-panel" class="panel">
          <form onsubmit="submitGuess(event)" style="display:flex; flex-wrap:wrap; gap:12px; align-items:center;">
            <strong style="font-size:1.15rem;">타겟 특정 (정답 판별)</strong>
            <input id="guess-input" placeholder="용의자 이름 입력..." autocomplete="off"
              style="flex:1; min-width:220px; padding:14px 18px; border-radius:10px; background:var(--bg); color:var(--text); border:1px solid var(--border); font-size:1.25rem; font-weight:700;" />
            <button type="submit" class="btn btn-emerald" style="padding:14px 26px; font-size:1.05rem;">프로파일 확정</button>
          </form>
          <div id="guess-err" class="notice notice-err hidden" style="margin-top:12px; margin-bottom:0;"></div>
        </div>
      </div>
    </section>
  </main>

  <div id="modal-root"></div>

  <script>
    /**
     * ========================================================================
     * [고정 구글 시트 연동 설정 (GitHub Pages 배포용)]
     * ========================================================================
     * 구글 시트 Apps Script에서 웹 앱으로 배포한 URL을 아래에 붙여넣으면
     * GitHub Pages에 접속한 모든 학생과 교사 화면이 해당 고정 구글 시트와 자동 연동됩니다.
     * 비워두면 브라우저 LocalStorage 기본 더미 데이터(15명)로 동작합니다.
     */
    const FIXED_GAS_WEB_APP_URL = ${safeUrl};

    const KEY_STUDENTS = 'data_profiler_gh_students_v1';
    const KEY_COMPLETED = 'data_profiler_gh_completed_v1';
    const TEACHER_PIN = '1234';
    const DEFAULT_STUDENTS = ${safeJson};

    const LUNCH_OPTS = ['운동장(축구·농구)', '교실휴식·수다', '급식실·매점오픈런', '독서·자습'];
    const GAME_OPTS = ['AOS(롤 등)', 'FPS(발로란트·배그 등)', '스포츠(FC온라인 등)', '콘솔·스팀', '게임안함'];
    const COMMUTE_OPTS = ['도보', '대중교통(버스)', '자전거·퍼스널모빌리티', '부모님차량'];
    const SUBJECT_OPTS = ['수학·과학', '정보·기술', '체육·예체능', '인문·사회'];
    const MBTI_OPTS = ['ISTJ','ISFJ','INFJ','INTJ','ISTP','ISFP','INFP','INTP','ESTP','ESFP','ENFP','ENTP','ESTJ','ESFJ','ENFJ','ENTJ'];

    const CLUE_META = [
      { key: 'lunchActivity', idx: '01', type: '범주형', label: '점심시간활동' },
      { key: 'favoriteGame', idx: '02', type: '범주형', label: '최애게임장르' },
      { key: 'commute', idx: '03', type: '범주형', label: '통학수단' },
      { key: 'favoriteSubject', idx: '04', type: '범주형', label: '선호과목계열' },
      { key: 'wakeTime', idx: '05', type: '수치형', label: '기상시간' },
      { key: 'shoeSize', idx: '06', type: '수치형', label: '발사이즈' },
      { key: 'mbti', idx: '07', type: '범주형', label: 'MBTI' },
      { key: 'favoriteSnack', idx: '08', type: '단답형', label: '최애야식' },
      { key: 'statusMessage', idx: '09', type: '비정형', label: '상태메시지' },
    ];

    let students = [];
    let completedStudents = [];
    let teacherAuthed = false;
    let currentTarget = null;
    let revealedClues = [];
    const formSelected = { lunchActivity: '', favoriteGame: '', commute: '', favoriteSubject: '' };

    function esc(str) {
      return String(str).replace(/[&<>"']/g, (m) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
    }
    function fmtVal(s, key) { return key === 'shoeSize' ? s[key] + 'mm' : String(s[key]); }

    async function postGas(payload) {
      const res = await fetch(FIXED_GAS_WEB_APP_URL, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      if (json.ok === false) throw new Error(json.error || '구글 시트 오류');
      return json;
    }

    async function syncFromBackend() {
      if (FIXED_GAS_WEB_APP_URL) {
        document.getElementById('btn-sync').classList.remove('hidden');
        try {
          const res = await fetch(FIXED_GAS_WEB_APP_URL + '?action=getAll&_t=' + Date.now(), { redirect: 'follow' });
          const json = await res.json();
          if (json.ok !== false) {
            students = Array.isArray(json.students) ? json.students : [];
            completedStudents = Array.isArray(json.completed) ? json.completed : [];
          }
        } catch (e) {
          console.error(e);
        }
      } else {
        try {
          const rawS = localStorage.getItem(KEY_STUDENTS);
          students = rawS ? JSON.parse(rawS) : JSON.parse(JSON.stringify(DEFAULT_STUDENTS));
          if (!rawS) localStorage.setItem(KEY_STUDENTS, JSON.stringify(students));
          completedStudents = JSON.parse(localStorage.getItem(KEY_COMPLETED) || '[]');
        } catch (e) {
          students = JSON.parse(JSON.stringify(DEFAULT_STUDENTS));
          completedStudents = [];
        }
      }
      updateTopCount();
      renderProfilingBoard();
    }

    function initControls() {
      const mbtiSel = document.getElementById('f-mbti');
      mbtiSel.innerHTML = '<option value="">MBTI 선택</option>' + MBTI_OPTS.map((m) => '<option value="'+m+'">'+m+'</option>').join('');
      renderOptGroup('opt-lunch', LUNCH_OPTS, 'lunchActivity');
      renderOptGroup('opt-game', GAME_OPTS, 'favoriteGame');
      renderOptGroup('opt-commute', COMMUTE_OPTS, 'commute');
      renderOptGroup('opt-subject', SUBJECT_OPTS, 'favoriteSubject');
    }

    function renderOptGroup(elId, opts, fieldKey) {
      const box = document.getElementById(elId);
      box.innerHTML = opts.map((opt) =>
        '<button type="button" class="opt-btn ' + (formSelected[fieldKey] === opt ? 'selected' : '') +
        '" onclick="selectOpt(\\'' + fieldKey + '\\', \\'' + opt + '\\', \\'' + elId + '\\')">' + esc(opt) + '</button>'
      ).join('');
    }
    function selectOpt(key, val, elId) {
      formSelected[key] = val;
      const map = { lunchActivity: LUNCH_OPTS, favoriteGame: GAME_OPTS, commute: COMMUTE_OPTS, favoriteSubject: SUBJECT_OPTS };
      renderOptGroup(elId, map[key], key);
    }

    function updateTopCount() {
      const modeText = FIXED_GAS_WEB_APP_URL ? '구글 시트 연동 · ' : '';
      document.getElementById('topCount').textContent = modeText + '등록 요원 ' + students.length + '명';
    }

    function switchTab(tab) {
      ['register', 'profiling'].forEach((t) => {
        document.getElementById('view-' + t).classList.toggle('hidden', t !== tab);
        document.getElementById('tab-' + t).classList.toggle('active', t === tab);
      });
      if (tab === 'profiling') renderProfilingBoard();
    }

    function resetRegForm() {
      document.getElementById('reg-form').reset();
      Object.keys(formSelected).forEach((k) => formSelected[k] = '');
      initControls();
      document.getElementById('reg-notice').classList.add('hidden');
    }

    async function handleRegister(e) {
      e.preventDefault();
      const notice = document.getElementById('reg-notice');
      const btn = document.getElementById('btn-submit');
      const name = document.getElementById('f-name').value.trim();
      const mbti = document.getElementById('f-mbti').value;
      const wakeTime = document.getElementById('f-wake').value;
      const shoeSize = parseInt(document.getElementById('f-shoe').value, 10);
      const favoriteSnack = document.getElementById('f-snack').value.trim();
      const statusMessage = document.getElementById('f-status').value.trim();

      if (!name || !mbti || !formSelected.lunchActivity || !formSelected.favoriteGame || !formSelected.commute || !formSelected.favoriteSubject || !wakeTime || isNaN(shoeSize) || !favoriteSnack || !statusMessage) {
        notice.className = 'notice notice-err';
        notice.textContent = '⚠️ 모든 10개 항목을 빠짐없이 선택 및 입력해주세요.';
        return;
      }

      const rec = {
        id: 'agent-' + Date.now(),
        name, mbti, wakeTime, shoeSize, favoriteSnack, statusMessage,
        lunchActivity: formSelected.lunchActivity,
        favoriteGame: formSelected.favoriteGame,
        commute: formSelected.commute,
        favoriteSubject: formSelected.favoriteSubject
      };

      btn.disabled = true;
      btn.textContent = '전송 중...';
      try {
        if (FIXED_GAS_WEB_APP_URL) {
          const res = await postGas({ action: 'saveStudent', data: rec });
          students = Array.isArray(res.students) ? res.students : students;
        } else {
          const idx = students.findIndex((s) => s.name === name);
          if (idx >= 0) students[idx] = rec; else students.push(rec);
          localStorage.setItem(KEY_STUDENTS, JSON.stringify(students));
        }
        updateTopCount();
        resetRegForm();
        notice.className = 'notice';
        notice.textContent = '✅ 데이터 패킷이 중앙 서버에 암호화 적재되었습니다.';
      } catch (err) {
        notice.className = 'notice notice-err';
        notice.textContent = '⚠️ 저장 실패: ' + (err.message || '네트워크 오류');
      } finally {
        btn.disabled = false;
        btn.textContent = '요원 데이터 등록';
      }
    }

    function checkPin(e) {
      e.preventDefault();
      const val = document.getElementById('pin-input').value.trim();
      if (val === TEACHER_PIN) {
        teacherAuthed = true;
        document.getElementById('pin-err').classList.add('hidden');
        document.getElementById('pin-gate').classList.add('hidden');
        document.getElementById('teacher-console').classList.remove('hidden');
        syncFromBackend();
      } else {
        document.getElementById('pin-err').classList.remove('hidden');
        document.getElementById('pin-input').value = '';
      }
    }

    function getMatchingCandidates() {
      if (!currentTarget || revealedClues.length === 0) return students;
      return students.filter((s) => revealedClues.every((k) => String(s[k]).trim().toLowerCase() === String(currentTarget[k]).trim().toLowerCase()));
    }

    function scanNewTarget() {
      document.getElementById('guess-err').classList.add('hidden');
      document.getElementById('guess-input').value = '';
      if (students.length === 0) return;
      const remaining = students.filter((s) => !completedStudents.includes(s.name));
      if (remaining.length === 0) {
        currentTarget = null;
        revealedClues = [];
        renderProfilingBoard();
        openAllClearModal();
        fireParticles();
        return;
      }
      currentTarget = remaining[Math.floor(Math.random() * remaining.length)];
      revealedClues = [];
      renderProfilingBoard();
    }

    function revealClue(key) {
      if (!currentTarget || revealedClues.includes(key)) return;
      revealedClues.push(key);
      renderProfilingBoard();
    }

    function renderProfilingBoard() {
      if (!teacherAuthed) return;
      const total = students.length;
      const done = students.filter((s) => completedStudents.includes(s.name)).length;
      const rem = total - done;
      document.getElementById('status-board').innerHTML =
        '잔여 타겟: <span style="color:var(--azure)">' + rem + '명</span> &nbsp;|&nbsp; 검거 완료: <span style="color:var(--emerald)">' + done + '명</span> &nbsp;|&nbsp; 총 데이터베이스: ' + total + '명';

      const cands = getMatchingCandidates();
      const btnCands = document.getElementById('btn-cands');
      btnCands.disabled = !currentTarget;
      btnCands.textContent = '현재 조건 후보자 명단 (' + cands.length + '명)';

      document.getElementById('analysis-summary').innerHTML =
        '공개된 단서 수: <span style="color:var(--azure)">' + revealedClues.length + ' / 9개</span> &nbsp;·&nbsp; 이론상 남은 용의자 후보 수: <span style="color:' +
        (currentTarget && revealedClues.length > 0 && cands.length === 1 ? 'var(--emerald)' : 'var(--text)') + '; font-size:1.5rem;">' + cands.length + '명</span>';

      const highIg = currentTarget && revealedClues.length > 0 && cands.length === 1;
      document.getElementById('high-ig-badge').classList.toggle('hidden', !highIg);
      const bar = document.getElementById('scan-bar');
      const pct = currentTarget && total ? (cands.length === 1 ? 100 : Math.max(6, Math.round((1 - cands.length / total) * 100))) : 0;
      bar.style.width = pct + '%';
      bar.className = 'progress-fill' + (highIg ? ' emerald' : '');

      const grid = document.getElementById('clue-matrix');
      if (!currentTarget) {
        grid.innerHTML = '<div class="panel" style="grid-column:1/-1; text-align:center; padding:64px 20px;"><h2 style="font-size:1.6rem; margin-bottom:10px;">' +
          (total === 0 ? '아직 등록된 학생 데이터가 없습니다' : '상단 [새 타겟 스캔] 버튼을 눌러 추적을 시작하세요') +
          '</h2><p class="muted">' + (total === 0 ? '학생들이 요원 등록을 완료한 뒤 [시트 새로고침]을 눌러주세요.' : '미출제 학생 1명이 무작위로 선정됩니다.') + '</p></div>';
        return;
      }

      grid.innerHTML = CLUE_META.map((m) => {
        const opened = revealedClues.includes(m.key);
        const val = fmtVal(currentTarget, m.key);
        const singleCnt = students.filter((s) => String(s[m.key]).toLowerCase() === String(currentTarget[m.key]).toLowerCase()).length;
        const longCls = m.key === 'statusMessage' || val.length > 10 ? ' long' : '';
        return '<div class="flip-scene"><div class="flip-inner ' + (opened ? 'flipped' : '') + '" onclick="revealClue(\\'' + m.key + '\\')">' +
          '<div class="flip-face"><div style="color:var(--azure);font-weight:700;">' + m.idx + ' · [' + m.type + ']</div>' +
          '<div style="font-size:2rem;font-weight:800;color:var(--text);">' + m.label + '</div><div class="muted" style="color:var(--azure);font-weight:600;">클릭하여 단서 공개</div></div>' +
          '<div class="flip-face flip-back ' + (singleCnt === 1 ? 'unique' : '') + '">' +
          '<div style="display:flex;justify-content:space-between;font-weight:700;color:' + (singleCnt === 1 ? 'var(--emerald)' : 'var(--azure)') + ';"><span>[' + m.type + '] ' + m.label + '</span><span class="muted">단독 ' + singleCnt + '명</span></div>' +
          '<div class="clue-val' + longCls + '">' + esc(val) + '</div>' +
          '<div class="muted">' + (singleCnt === 1 ? '⚡ 단독 식별 가능 속성' : '전체 ' + total + '명 중 ' + singleCnt + '명 보유') + '</div></div></div></div>';
      }).join('');
    }

    async function persistCompleted() {
      if (FIXED_GAS_WEB_APP_URL) {
        await postGas({ action: 'saveCompleted', completed: completedStudents });
      } else {
        localStorage.setItem(KEY_COMPLETED, JSON.stringify(completedStudents));
      }
    }

    async function submitGuess(e) {
      e.preventDefault();
      if (!currentTarget) return;
      const input = document.getElementById('guess-input');
      const err = document.getElementById('guess-err');
      const panel = document.getElementById('answer-panel');
      const ans = input.value.trim();

      if (ans === currentTarget.name) {
        const used = revealedClues.length;
        const solved = currentTarget;
        if (!completedStudents.includes(solved.name)) {
          completedStudents.push(solved.name);
          await persistCompleted();
        }
        revealedClues = CLUE_META.map((m) => m.key);
        err.classList.add('hidden');
        input.value = '';
        renderProfilingBoard();
        fireParticles();
        openCaptureModal(solved, used);
      } else {
        err.textContent = '⚠️ 데이터 불일치! 현재 조건과 맞지 않는 대상입니다.';
        err.classList.remove('hidden');
        panel.classList.remove('glitch');
        void panel.offsetWidth;
        panel.classList.add('glitch');
      }
    }

    function closeModal() { document.getElementById('modal-root').innerHTML = ''; }

    function openCandidatesModal() {
      const cands = getMatchingCandidates();
      document.getElementById('modal-root').innerHTML =
        '<div class="modal-bg"><div class="modal-box"><div style="display:flex;justify-content:space-between;align-items:center;"><h2>현재 조건 일치 후보자 (' + cands.length + '명)</h2><button class="btn" onclick="closeModal()">닫기</button></div>' +
        '<div class="cand-grid">' + cands.map((c) =>
          '<button class="cand-btn" onclick="pickCandidate(\\'' + esc(c.name) + '\\')">' + esc(c.name) + '</button>'
        ).join('') + '</div></div></div>';
    }
    function pickCandidate(name) {
      document.getElementById('guess-input').value = name;
      closeModal();
    }

    function openCaptureModal(target, used) {
      const rem = students.filter((s) => !completedStudents.includes(s.name)).length;
      document.getElementById('modal-root').innerHTML =
        '<div class="modal-bg"><div class="modal-box" style="text-align:center; border:2px solid var(--emerald);">' +
        '<h2 style="font-size:2rem; margin-bottom:10px;">🎯 타겟 특정 완료! ' + esc(target.name) + ' 요원입니다.</h2>' +
        '<p style="font-size:1.2rem; color:var(--azure); font-weight:700; margin-bottom:20px;">(사용된 단서: ' + used + '개 / 9개)</p>' +
        '<div style="display:flex; justify-content:center; gap:10px;">' +
        '<button class="btn btn-azure" onclick="closeModal(); scanNewTarget();">' + (rem === 0 ? '최종 결과 보기' : '다음 타겟 스캔') + '</button>' +
        '<button class="btn" onclick="closeModal()">닫기</button></div></div></div>';
    }

    function openAllClearModal() {
      document.getElementById('modal-root').innerHTML =
        '<div class="modal-bg"><div class="modal-box" style="text-align:center; border:2px solid var(--emerald);">' +
        '<h2 style="font-size:2rem; margin-bottom:10px;">🏆 전원 검거 완료!</h2>' +
        '<p class="muted" style="font-size:1.05rem; margin-bottom:22px;">등록된 ' + students.length + '명의 요원을 모두 프로파일링했습니다.</p>' +
        '<button class="btn btn-emerald" onclick="closeModal(); resetCompletedOnly();">출제 기록만 초기화</button></div></div>';
    }

    function openResetDbModal() {
      document.getElementById('modal-root').innerHTML =
        '<div class="modal-bg"><div class="modal-box" style="max-width:440px; border-color:var(--coral);">' +
        '<h3 style="font-size:1.3rem; margin-bottom:10px;">전체 DB를 초기화할까요?</h3>' +
        '<p class="muted" style="margin-bottom:20px;">' +
        (FIXED_GAS_WEB_APP_URL ? '연동된 구글 시트의 학생DB와 검거기록이 모두 비워집니다.' : '모든 등록 데이터와 검거 기록이 기본 더미 데이터 15명으로 되돌아갑니다.') +
        '</p><div style="display:flex; justify-content:flex-end; gap:8px;">' +
        '<button class="btn" onclick="closeModal()">취소</button>' +
        '<button class="btn btn-coral" onclick="resetAllDb()">초기화 실행</button></div></div></div>';
    }

    async function resetCompletedOnly() {
      completedStudents = [];
      await persistCompleted();
      currentTarget = null;
      revealedClues = [];
      renderProfilingBoard();
    }

    async function resetAllDb() {
      if (FIXED_GAS_WEB_APP_URL) {
        await postGas({ action: 'resetAll' });
        students = [];
        completedStudents = [];
      } else {
        students = JSON.parse(JSON.stringify(DEFAULT_STUDENTS));
        completedStudents = [];
        localStorage.setItem(KEY_STUDENTS, JSON.stringify(students));
        localStorage.setItem(KEY_COMPLETED, JSON.stringify(completedStudents));
      }
      currentTarget = null;
      revealedClues = [];
      closeModal();
      updateTopCount();
      renderProfilingBoard();
    }

    function fireParticles() {
      const cv = document.getElementById('fxCanvas');
      const ctx = cv.getContext('2d');
      cv.width = window.innerWidth;
      cv.height = window.innerHeight;
      const colors = ['#0284C7', '#059669', '#0EA5E9', '#10B981', '#F59E0B'];
      const pts = Array.from({ length: 90 }, () => {
        const a = Math.random() * Math.PI * 2;
        const sp = 3 + Math.random() * 9;
        return { x: cv.width / 2, y: cv.height * 0.45, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 3, sz: 5 + Math.random() * 5, c: colors[Math.floor(Math.random() * colors.length)], al: 1 };
      });
      function frame() {
        ctx.clearRect(0, 0, cv.width, cv.height);
        let alive = 0;
        pts.forEach((p) => {
          if (p.al <= 0) return;
          alive++;
          p.x += p.vx; p.y += p.vy; p.vy += 0.22; p.al -= 0.015;
          ctx.globalAlpha = Math.max(0, p.al);
          ctx.fillStyle = p.c;
          ctx.fillRect(p.x, p.y, p.sz, p.sz * 0.7);
        });
        if (alive > 0) requestAnimationFrame(frame);
        else ctx.clearRect(0, 0, cv.width, cv.height);
      }
      frame();
    }

    initControls();
    syncFromBackend();
  </script>
</body>
</html>`;
}

export function downloadStandaloneHtml(
  students: StudentProfile[],
  fixedGasWebAppUrl = ''
): void {
  const html = buildStandaloneHtml(students, fixedGasWebAppUrl);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'index.html';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
