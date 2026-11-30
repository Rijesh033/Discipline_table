import { useState } from 'react';
import {
  CalendarDays,
  CheckSquare,
  LogOut,
  Moon,
  SlidersHorizontal,
  Sun,
  Table2,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExcelSheetView } from './components/ExcelSheetView';
import { GitHubGrid } from './components/GitHubGrid';
import { ManageProtocol } from './components/ManageProtocol';
import { MonthsHorizon } from './components/MonthsHorizon';
import { SignInView } from './components/SignInView';
import { TodayChecklist } from './components/TodayChecklist';
import { DisciplineProvider, useDiscipline } from './context/DisciplineContext';
import { getLocalDateKey } from './utils/dateUtils';

type AppTab = 'today' | 'sheet' | 'months' | 'protocol';

function DashboardShell() {
  const { user, authReady, dataLoading, theme, toggleTheme, signOut } = useDiscipline();
  const [activeTab, setActiveTab] = useState<AppTab>('sheet');
  const [selectedDate, setSelectedDate] = useState<string>(() => getLocalDateKey());

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F7F5] dark:bg-[#0B0D10]">
        <div className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
          Loading Cadence...
        </div>
      </div>
    );
  }

  if (!user) {
    return <SignInView />;
  }

  const handleSelectDateAndOpenChecklist = (dateKey: string) => {
    setSelectedDate(dateKey);
    setActiveTab('today');
  };

  return (
    <div className="min-h-screen bg-[#F7F7F5] dark:bg-[#0B0D10] text-zinc-900 dark:text-zinc-100 pb-20 lg:pb-12">
      {/* Top App Bar (48px on mobile for <=15% combined sticky height, 60px on desktop) */}
      <header className="sticky top-0 z-30 h-12 lg:h-15 bg-[#F7F7F5]/90 dark:bg-[#0B0D10]/90 backdrop-blur-md border-b border-zinc-200/80 dark:border-zinc-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-full flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('sheet');
            }}
            className="font-display text-base lg:text-lg font-bold tracking-tight whitespace-nowrap shrink-0"
          >
            Cadence
          </a>

          {/* Desktop Center Navigation Links */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium">
            <button
              type="button"
              onClick={() => setActiveTab('sheet')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'sheet'
                  ? 'text-zinc-950 dark:text-zinc-50 underline underline-offset-8 decoration-[#216e39] dark:decoration-[#39d353] decoration-2'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              Excel Sheet
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('today')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'today'
                  ? 'text-zinc-950 dark:text-zinc-50 underline underline-offset-8 decoration-[#216e39] dark:decoration-[#39d353] decoration-2'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              Daily Boxes
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('months')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'months'
                  ? 'text-zinc-950 dark:text-zinc-50 underline underline-offset-8 decoration-[#216e39] dark:decoration-[#39d353] decoration-2'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              All Months
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('protocol')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'protocol'
                  ? 'text-zinc-950 dark:text-zinc-50 underline underline-offset-8 decoration-[#216e39] dark:decoration-[#39d353] decoration-2'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              Protocol
            </button>
          </nav>

          {/* Right Utility Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              onClick={() => void toggleTheme()}
              className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/60 dark:hover:bg-zinc-800/80 transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => void signOut()}
              aria-label="Sign out"
              className="min-h-[44px] px-2.5 lg:px-3 rounded-xl flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-200/60 dark:hover:bg-zinc-800/80 transition-colors whitespace-nowrap"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="top" className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 lg:pt-7">
        {dataLoading ? (
          <div className="py-16 text-center text-sm text-zinc-500 dark:text-zinc-400">
            Syncing your discipline sheet...
          </div>
        ) : activeTab === 'protocol' ? (
          <ManageProtocol />
        ) : activeTab === 'sheet' ? (
          <div className="space-y-5">
            <GitHubGrid
              selectedDate={selectedDate}
              onSelectDate={handleSelectDateAndOpenChecklist}
            />
            <ExcelSheetView
              selectedDate={selectedDate}
              onSelectDate={handleSelectDateAndOpenChecklist}
              onOpenManage={() => setActiveTab('protocol')}
            />
          </div>
        ) : (
          <>
            {/* Mobile Single-Tab View */}
            <div className="lg:hidden">
              {activeTab === 'today' ? (
                <TodayChecklist
                  selectedDate={selectedDate}
                  onSelectDate={setSelectedDate}
                  onOpenManage={() => setActiveTab('protocol')}
                />
              ) : (
                <MonthsHorizon
                  selectedDate={selectedDate}
                  onSelectDate={handleSelectDateAndOpenChecklist}
                />
              )}
            </div>

            {/* Desktop Full 2-Column Layout when on Daily Boxes, or centered Months Horizon */}
            <div className="hidden lg:block">
              {activeTab === 'today' ? (
                <div className="grid grid-cols-12 gap-8 items-start">
                  <div className="col-span-6">
                    <TodayChecklist
                      selectedDate={selectedDate}
                      onSelectDate={setSelectedDate}
                      onOpenManage={() => setActiveTab('protocol')}
                    />
                  </div>
                  <div className="col-span-6">
                    <MonthsHorizon
                      selectedDate={selectedDate}
                      onSelectDate={setSelectedDate}
                    />
                  </div>
                </div>
              ) : (
                <div className="max-w-4xl mx-auto">
                  <MonthsHorizon
                    selectedDate={selectedDate}
                    onSelectDate={handleSelectDateAndOpenChecklist}
                  />
                </div>
              )}
            </div>
          </>
        )}
      </main>

      {/* Mobile Fixed Bottom Thumb Navigation Bar (56px height, 4 tabs) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-white/95 dark:bg-[#13161C]/95 backdrop-blur-md border-t border-zinc-200 dark:border-zinc-800 pb-safe"
      >
        <div className="grid grid-cols-4 h-full max-w-md mx-auto">
          <button
            type="button"
            onClick={() => setActiveTab('today')}
            className={`flex flex-col items-center justify-center gap-0.5 transition-colors ${
              activeTab === 'today'
                ? 'text-[#216e39] dark:text-[#39d353]'
                : 'text-zinc-500 dark:text-zinc-400'
            }`}
          >
            <CheckSquare className="w-5 h-5" />
            <span className="text-[11px] font-medium tracking-tight">Today</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('sheet')}
            className={`flex flex-col items-center justify-center gap-0.5 transition-colors ${
              activeTab === 'sheet'
                ? 'text-[#216e39] dark:text-[#39d353]'
                : 'text-zinc-500 dark:text-zinc-400'
            }`}
          >
            <Table2 className="w-5 h-5" />
            <span className="text-[11px] font-medium tracking-tight">Sheet</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('months')}
            className={`flex flex-col items-center justify-center gap-0.5 transition-colors ${
              activeTab === 'months'
                ? 'text-[#216e39] dark:text-[#39d353]'
                : 'text-zinc-500 dark:text-zinc-400'
            }`}
          >
            <CalendarDays className="w-5 h-5" />
            <span className="text-[11px] font-medium tracking-tight">Months</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('protocol')}
            className={`flex flex-col items-center justify-center gap-0.5 transition-colors ${
              activeTab === 'protocol'
                ? 'text-[#216e39] dark:text-[#39d353]'
                : 'text-zinc-500 dark:text-zinc-400'
            }`}
          >
            <SlidersHorizontal className="w-5 h-5" />
            <span className="text-[11px] font-medium tracking-tight">Protocol</span>
          </button>
        </div>
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <DisciplineProvider>
        <DashboardShell />
      </DisciplineProvider>
    </ErrorBoundary>
  );
}
