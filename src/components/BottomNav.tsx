import React from 'react';
import { ArrowDown, Map as MapIcon, Shield, ShoppingBag, User } from 'lucide-react';
import { NavTab } from '../types/game';

interface BottomNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  recommendShop?: boolean;
  shopBrokenArmor?: boolean;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
  recommendShop = false,
  shopBrokenArmor = false,
}) => {
  const tabs: { id: NavTab; label: string; icon: React.ReactNode }[] = [
    { id: 'map', label: 'Карта', icon: <MapIcon className="w-5 h-5" /> },
    { id: 'shop', label: 'Магазин', icon: <ShoppingBag className="w-5 h-5" /> },
    { id: 'profile', label: 'Профиль', icon: <User className="w-5 h-5" /> },
    { id: 'heroes', label: 'Герои', icon: <Shield className="w-5 h-5" /> },
  ];

  const showShopHint = (recommendShop || shopBrokenArmor) && activeTab !== 'shop';

  return (
    <nav
      aria-label="Основная навигация"
      className="fixed bottom-0 inset-x-0 z-30 bg-[#fff9f0] border-t-2 border-[#dfc3a5] min-h-14 sm:min-h-16 px-3 py-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] flex items-center justify-center shadow-[0_-3px_14px_rgba(92,59,49,0.07)]"
    >
      <div className="w-full max-w-md grid grid-cols-4 gap-1.5 relative">
        {tabs.map((t) => {
          const active = activeTab === t.id;
          const isShopHighlight = t.id === 'shop' && showShopHint;
          return (
            <button
              key={t.id}
              type="button"
              data-testid={`nav-tab-${t.id}`}
              onClick={() => onSelectTab(t.id)}
              className={`relative flex flex-col items-center justify-center py-1.5 rounded-2xl text-xs font-extrabold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#fde7c5] text-[#6d3410] border border-[#dfa560] border-b-[3px] shadow-xs'
                  : isShopHighlight
                  ? 'bg-[#fff2d6] text-[#9a460f] border-2 border-[#f59e0b] animate-pulse'
                  : 'text-[#876758] hover:text-[#3c241d] hover:bg-[#f6ead9] border border-transparent'
              }`}
            >
              {isShopHighlight && (
                <div
                  data-testid="shop-hint-arrow"
                  className="pointer-events-none absolute -top-11 left-1/2 -translate-x-1/2 flex flex-col items-center"
                >
                  <span className="px-2 py-0.5 rounded-lg bg-[#d97706] text-white text-[10px] font-extrabold whitespace-nowrap shadow-md">
                    {shopBrokenArmor ? 'Почини броню!' : 'Усилься здесь!'}
                  </span>
                  <ArrowDown className="w-4 h-4 text-[#d97706] animate-bounce drop-shadow" />
                </div>
              )}
              {t.icon}
              <span className="mt-0.5">{t.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
