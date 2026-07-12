'use client'

import { triggerHapticFeedback } from '@/utils/ui';
import { playSfx } from '@/utils/sfx';

type NavIconProps = { active?: boolean };

function DiceIcon({ active }: NavIconProps) {
  const stroke = active ? '#14b8a6' : 'currentColor';
  const fill = active ? 'rgba(20,184,166,0.2)' : 'rgba(255,255,255,0.06)';
  return (
    <svg viewBox="0 0 32 32" className="w-full h-full" fill="none" aria-hidden>
      <rect x="4" y="4" width="24" height="24" rx="6" fill={fill} stroke={stroke} strokeWidth="2" />
      <circle cx="11" cy="11" r="2" fill={stroke} />
      <circle cx="21" cy="11" r="2" fill={stroke} />
      <circle cx="16" cy="16" r="2" fill={stroke} />
      <circle cx="11" cy="21" r="2" fill={stroke} />
      <circle cx="21" cy="21" r="2" fill={stroke} />
    </svg>
  );
}

function MineIcon({ active }: NavIconProps) {
  const stroke = active ? '#14b8a6' : 'currentColor';
  const fill = active ? 'rgba(20,184,166,0.2)' : 'rgba(255,255,255,0.06)';
  return (
    <svg viewBox="0 0 32 32" className="w-full h-full" fill="none" aria-hidden>
      <circle cx="16" cy="16" r="12" fill={fill} stroke={stroke} strokeWidth="2" />
      <path d="M12 20l8-8" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M18.5 10.5l3 3" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M19.5 9.5c1.2-1.2 3.3-1.2 4.5 0s1.2 3.3 0 4.5" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
      <path d="M10 19l-2.5 2.5c-.8.8-.8 2 0 2.8s2 .8 2.8 0L13 22" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function FriendsIcon({ active }: NavIconProps) {
  const stroke = active ? '#14b8a6' : 'currentColor';
  const fill = active ? 'rgba(20,184,166,0.2)' : 'rgba(255,255,255,0.06)';
  return (
    <svg viewBox="0 0 32 32" className="w-full h-full" fill="none" aria-hidden>
      <circle cx="16" cy="16" r="12" fill={fill} stroke={stroke} strokeWidth="2" />
      <circle cx="16" cy="13" r="3.2" stroke={stroke} strokeWidth="2" />
      <path d="M10.5 22c1.2-2.4 3.1-3.5 5.5-3.5s4.3 1.1 5.5 3.5" stroke={stroke} strokeWidth="2" />
      <circle cx="23" cy="12.5" r="2.2" stroke={stroke} strokeWidth="1.7" />
      <circle cx="9" cy="12.5" r="2.2" stroke={stroke} strokeWidth="1.7" />
    </svg>
  );
}

function EarnIcon({ active }: NavIconProps) {
  const stroke = active ? '#14b8a6' : 'currentColor';
  const fill = active ? 'rgba(20,184,166,0.2)' : 'rgba(255,255,255,0.06)';
  return (
    <svg viewBox="0 0 32 32" className="w-full h-full" fill="none" aria-hidden>
      <circle cx="16" cy="16" r="12" fill={fill} stroke={stroke} strokeWidth="2" />
      <rect x="11" y="10" width="10" height="13" rx="2" stroke={stroke} strokeWidth="2" />
      <path d="M13.5 10V9c0-1.4 1.1-2.5 2.5-2.5s2.5 1.1 2.5 2.5v1" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M14 16h4M14 19.5h4" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="16" cy="13.5" r="1" fill={stroke} />
    </svg>
  );
}

function WithdrawIcon({ active }: NavIconProps) {
  const stroke = active ? '#14b8a6' : 'currentColor';
  const fill = active ? 'rgba(20,184,166,0.2)' : 'rgba(255,255,255,0.06)';
  return (
    <svg viewBox="0 0 32 32" className="w-full h-full" fill="none" aria-hidden>
      <circle cx="16" cy="16" r="12" fill={fill} stroke={stroke} strokeWidth="2" />
      <rect x="8.5" y="12" width="15" height="10" rx="2.5" stroke={stroke} strokeWidth="2" />
      <path d="M8.5 15h15" stroke={stroke} strokeWidth="2" />
      <circle cx="20.5" cy="19" r="1.4" fill={stroke} />
      <path d="M16 7.5v5M13.5 10L16 12.5 18.5 10" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const navItems = [
  { name: 'Game', view: 'game', Icon: DiceIcon },
  { name: 'Mine', view: 'mine', Icon: MineIcon },
  { name: 'Friends', view: 'friends', Icon: FriendsIcon },
  { name: 'Earn', view: 'earn', Icon: EarnIcon },
  { name: 'Withdraw', view: 'airdrop', Icon: WithdrawIcon },
];

interface NavigationProps {
  currentView: string;
  setCurrentView: (view: string) => void;
}

export default function Navigation({ currentView, setCurrentView }: NavigationProps) {
  const handleViewChange = (view: string) => {
    if (typeof setCurrentView !== 'function') {
      console.error('setCurrentView is not a function:', setCurrentView);
      return;
    }
    if (view === currentView) return;

    try {
      playSfx('nav');
      triggerHapticFeedback(window, 'light');
      setCurrentView(view);
    } catch (error) {
      console.error('Error occurred while changing view:', error);
    }
  };

  if (typeof setCurrentView !== 'function') {
    return null;
  }

  return (
    <div className="fixed bottom-0 left-1/2 transform -translate-x-1/2 w-full max-w-xl bg-[#0a1018]/95 backdrop-blur-md flex justify-around items-center z-40 text-xs border-t border-[#14b8a6]/20 max-h-24">
      {navItems.map((item) => {
        const isActive = currentView === item.view;
        const { Icon } = item;
        return (
          <button
            key={item.name}
            type="button"
            onClick={() => handleViewChange(item.view)}
            className="flex-1"
          >
            <div
              className={`flex flex-col items-center justify-center h-16 m-1 p-2 rounded-2xl transition-all ${
                isActive
                  ? 'text-[#14b8a6] bg-[#14b8a6]/15 border border-[#14b8a6]/35 shadow-[0_0_16px_rgba(20,184,166,0.15)]'
                  : 'text-[#64748b] border border-transparent'
              }`}
            >
              <div className="w-8 h-8 relative">
                <Icon active={isActive} />
              </div>
              <p className={`mt-1 font-semibold ${isActive ? 'text-[#14b8a6]' : ''}`}>
                {item.name}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
}
