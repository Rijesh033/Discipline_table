import { Check, Moon, ShieldCheck, BookOpen, Droplets, ArrowRight, Clock } from 'lucide-react';
import { useDiscipline } from '../context/DisciplineContext';

export function SignInView() {
  const { signInWithGoogle, authError, theme, toggleTheme } = useDiscipline();

  const previewProtocol = [
    { icon: Moon, title: '8 Hours of Sleep', meta: 'Recovery · 8h sleep', boxes: [1, 1, 1, 1, 1, 0, 1] },
    { icon: Droplets, title: '3L Water Intake', meta: 'Hydration · 3.0 L daily', boxes: [1, 1, 0, 1, 1, 1, 1] },
    { icon: ShieldCheck, title: 'No Porn / Clean Mind', meta: 'Mental · 0 lapses', boxes: [1, 1, 1, 1, 1, 1, 1] },
    { icon: Clock, title: '4 Hours Deep Study', meta: 'Focus · 4.0 h focused', boxes: [1, 0, 1, 1, 1, 1, 0] },
    { icon: BookOpen, title: 'Reading Books (20 Pages)', meta: 'Growth · 20 pages', boxes: [1, 1, 1, 0, 1, 1, 1] },
  ];

  return (
    <div className="min-h-screen bg-[#F7F7F5] dark:bg-[#0B0D10] text-zinc-900 dark:text-zinc-100 flex flex-col">
      <header className="w-full max-w-6xl mx-auto px-5 h-16 flex items-center justify-between gap-8">
        <span className="font-display text-lg font-bold tracking-tight whitespace-nowrap shrink-0">
          Cadence
        </span>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => void toggleTheme()}
            className="min-h-[44px] px-3 py-2 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
          >
            {theme === 'dark' ? 'Light mode' : 'Dark mode'}
          </button>
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
          >
            Sign in
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-5 py-8 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        <section className="lg:col-span-6 space-y-6">
          <p className="text-xs font-medium text-[#216e39] dark:text-[#39d353] tracking-tight">
            Multi-month Excel sheet & GitHub-style discipline tracker
          </p>
          <h1
            className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 leading-[1.12]"
            style={{ textWrap: 'balance' }}
          >
            Every green box builds the next three months.
          </h1>
          <p className="text-base text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-xl">
            Track 8 hours of sleep, 3L water, clean mind, 4 hours of study, reading books, and
            daily training in an Excel-style multi-month sheet and GitHub-style green activity grid.
          </p>

          {authError && (
            <div className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-sm text-red-700 dark:text-red-300 max-w-xl">
              {authError}
            </div>
          )}

          <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="min-h-[48px] px-6 py-3 rounded-xl bg-[#216e39] hover:bg-[#1a592d] text-white text-sm font-semibold flex items-center justify-center gap-2.5 transition-colors active:scale-[0.98]"
            >
              <span>Continue with Google</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <span className="text-xs text-zinc-500 dark:text-zinc-400 text-center sm:text-left">
              12 core habits ready · Synced across devices
            </span>
          </div>
        </section>

        <section className="lg:col-span-6">
          <div className="rounded-2xl bg-white dark:bg-[#13161C] border border-zinc-200 dark:border-zinc-800 overflow-hidden shadow-sm">
            <div className="px-4 py-3.5 bg-zinc-50 dark:bg-[#161b22] border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <div>
                <h2 className="font-display text-sm font-semibold">Starter Discipline Sheet</h2>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  12 daily points · All months · CSV export
                </p>
              </div>
              <span className="font-mono-tabular text-xs font-semibold text-[#216e39] dark:text-[#39d353]">
                M · T · W · T · F · S · S
              </span>
            </div>

            <div className="divide-y divide-zinc-200 dark:divide-zinc-800/80">
              {previewProtocol.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="px-4 py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 text-zinc-500 dark:text-zinc-400 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-medium truncate">{item.title}</p>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                          {item.meta}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
                      {item.boxes.map((b, idx) => (
                        <span
                          key={idx}
                          className={`w-6 h-6 rounded-[4px] flex items-center justify-center ${
                            b
                              ? 'bg-[#216e39] dark:bg-[#26a641] text-white'
                              : 'bg-[#ebedf0] dark:bg-[#161b22] border border-zinc-300/60 dark:border-zinc-700/60'
                          }`}
                        >
                          {b ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : null}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
