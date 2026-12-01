import { useCallback, useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { AgentRegistrationTab } from './components/AgentRegistrationTab';
import { ProfilingTrackerTab } from './components/ProfilingTrackerTab';
import { DataAdapter, getActiveGasUrl } from './services/dataAdapter';
import type { ActiveTab, StudentProfile } from './types/profiler';
import { downloadStandaloneHtml } from './utils/singleFileExporter';

const NAV_TABS: { id: ActiveTab; label: string }[] = [
  { id: 'register', label: '요원 등록 (학생 입력)' },
  { id: 'profiling', label: '프로파일링 추적 (교사용)' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('register');
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [completedStudents, setCompletedStudents] = useState<string[]>([]);
  const [isSheetConnected, setIsSheetConnected] = useState<boolean>(
    DataAdapter.isSheetConnected()
  );
  const [teacherAuthenticated, setTeacherAuthenticated] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const syncAll = useCallback(async () => {
    setSyncing(true);
    setLoadError(null);
    try {
      const result = await DataAdapter.loadAll();
      setStudents(result.students);
      setCompletedStudents(result.completed);
      setIsSheetConnected(result.source === 'sheet');
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : '데이터를 불러오는 중 오류가 발생했습니다.'
      );
      setIsSheetConnected(Boolean(getActiveGasUrl()));
    } finally {
      setLoaded(true);
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    syncAll();
  }, [syncAll]);

  const handleRegisterStudent = async (
    student: Omit<StudentProfile, 'id' | 'createdAt'>
  ) => {
    const result = await DataAdapter.saveStudent(student);
    setStudents(result.students);
    setIsSheetConnected(result.source === 'sheet');
    return { updated: result.updated, source: result.source };
  };

  const handleMarkCompleted = async (studentName: string) => {
    const updated = await DataAdapter.saveCompleted([
      ...completedStudents,
      studentName,
    ]);
    setCompletedStudents(updated);
  };

  const handleResetCompletedOnly = async () => {
    const updated = await DataAdapter.resetCompletedOnly();
    setCompletedStudents(updated);
  };

  const handleResetAllData = async () => {
    const { students: resetStudents, completed } =
      await DataAdapter.resetAllData();
    setStudents(resetStudents);
    setCompletedStudents(completed);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* Clean 3-Zone Top Navigation Bar (Light Classroom Theme) */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1520px] items-center justify-between gap-4 px-4 py-3.5 sm:gap-8 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('register')}
            className="font-display text-lg font-extrabold tracking-tight text-slate-900 transition-colors hover:text-sky-600 whitespace-nowrap shrink-0 sm:text-xl"
          >
            DATA PROFILER
          </button>

          {/* Zone 2: 2 Clean Navigation Tabs */}
          <nav
            aria-label="주요 메뉴"
            className="flex items-center gap-4 overflow-x-auto sm:gap-8"
          >
            {NAV_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 sm:text-sm ${
                    isActive
                      ? 'text-sky-700'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[15px] h-0.5 bg-sky-600"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action (Export GitHub Pages index.html) */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() =>
                downloadStandaloneHtml(students, getActiveGasUrl())
              }
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 transition-colors hover:border-sky-600 hover:bg-sky-50 hover:text-sky-800 whitespace-nowrap shrink-0 sm:px-4"
            >
              <Download className="h-3.5 w-3.5 text-sky-600" />
              <span>GitHub 배포용 HTML 저장</span>
            </button>
          </div>
        </div>
      </header>

      {/* Active Workspace View */}
      <main>
        {loadError && (
          <div className="mx-auto mt-4 max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="rounded-xl border border-rose-300 bg-rose-50 px-5 py-3 text-sm font-semibold text-rose-800">
              {loadError}
            </div>
          </div>
        )}

        {!loaded ? (
          <div className="flex min-h-[60vh] items-center justify-center text-sm font-medium text-slate-500">
            데이터베이스를 불러오는 중...
          </div>
        ) : (
          <>
            {activeTab === 'register' && (
              <AgentRegistrationTab
                totalCount={students.length}
                isSheetConnected={isSheetConnected}
                onRegister={handleRegisterStudent}
              />
            )}

            {activeTab === 'profiling' && (
              <ProfilingTrackerTab
                students={students}
                completedStudents={completedStudents}
                isSheetConnected={isSheetConnected}
                syncing={syncing}
                isAuthenticated={teacherAuthenticated}
                onAuthenticate={() => setTeacherAuthenticated(true)}
                onLock={() => setTeacherAuthenticated(false)}
                onSyncFromSheet={syncAll}
                onMarkCompleted={handleMarkCompleted}
                onResetCompletedOnly={handleResetCompletedOnly}
                onResetAllData={handleResetAllData}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
