import { BookOpen, ClipboardCheck, Gamepad2, Home, RotateCcw } from 'lucide-react';
import { AppView } from '../types';

interface HeaderProps {
  currentView: AppView;
  mistakeCount: number;
  onNavigate: (view: AppView) => void;
  onQuickExam: () => void;
}

const DESKTOP_NAV: { id: AppView; label: string }[] = [
  { id: 'home', label: '学习路线' },
  { id: 'study', label: '学习复习' },
  { id: 'practice', label: '闯关练习' },
  { id: 'exam', label: '模拟测试' },
  { id: 'mistakes', label: '错题巩固' },
];

const MOBILE_NAV: { id: AppView; label: string; icon: typeof Home }[] = [
  { id: 'home', label: '路线', icon: Home },
  { id: 'study', label: '学堂', icon: BookOpen },
  { id: 'practice', label: '闯关', icon: Gamepad2 },
  { id: 'exam', label: '测验', icon: ClipboardCheck },
  { id: 'mistakes', label: '错题', icon: RotateCcw },
];

export default function Header({ currentView, mistakeCount, onNavigate, onQuickExam }: HeaderProps) {
  return (
    <>
      <header className="sticky top-0 z-30 bg-[#FFFFFF]/95 backdrop-blur-md shadow-[0_1px_0_rgba(26,34,45,0.06)]">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 lg:px-8 h-14 md:h-[68px] flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="font-display text-xl md:text-[22px] font-bold tracking-[0.04em] text-[#1A222D] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#58CC02]"
          >
            砚池学堂
          </button>

          <nav className="hidden md:flex items-center gap-8" aria-label="主导航">
            {DESKTOP_NAV.map((item) => {
              const active = currentView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => onNavigate(item.id)}
                  className={`relative py-2 text-[15px] font-semibold tracking-[0.02em] whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#58CC02] ${
                    active ? 'text-[#3D8F00]' : 'text-[#5B6778] hover:text-[#1A222D]'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.id === 'mistakes' && mistakeCount > 0 && (
                    <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF4B4B] text-white text-[10px] leading-[18px] font-mono tabular-nums text-center font-bold">
                      {mistakeCount > 99 ? '99+' : mistakeCount}
                    </span>
                  )}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 -bottom-[17px] h-[3px] rounded-full bg-[#58CC02]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={onQuickExam}
            className="duo-btn-green px-4 md:px-5 py-1.5 md:py-2 text-xs md:text-sm whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#58CC02]"
          >
            开始测验
          </button>
        </div>
      </header>

      {/* Mobile thumb-friendly bottom navigation bar */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#FFFFFF]/96 backdrop-blur-md shadow-[0_-1px_0_rgba(26,34,45,0.07)] pb-[env(safe-area-inset-bottom)]"
        aria-label="移动端底部导航"
      >
        <div className="grid grid-cols-5 h-15">
          {MOBILE_NAV.map((item) => {
            const active = currentView === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
                  active ? 'text-[#3D8F00]' : 'text-[#738096]'
                }`}
              >
                <div
                  className={`relative px-2.5 py-0.5 rounded-xl transition-colors ${
                    active ? 'bg-[#F0FBE5]' : ''
                  }`}
                >
                  <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} />
                  {item.id === 'mistakes' && mistakeCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#FF4B4B] text-white text-[10px] leading-4 font-mono tabular-nums text-center font-bold">
                      {mistakeCount > 99 ? '99+' : mistakeCount}
                    </span>
                  )}
                </div>
                <span className="whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
