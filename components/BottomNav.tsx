import React from 'react';
import { Home, Compass, HandHeart, Sparkles } from 'lucide-react';
import { Tab } from '../types';
import { triggerHaptic } from '../utils';

interface BottomNavProps {
  activeTab: Tab;
  setActiveTab: (tab: Tab) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, setActiveTab }) => {
  const navItems = [
    { id: Tab.PRAYERS, label: 'المواقيت', icon: Home },
    { id: Tab.QIBLA, label: 'القبلة', icon: Compass },
    { id: Tab.ADHKAR, label: 'الأذكار', icon: HandHeart },
    { id: Tab.AI_DUA, label: 'دعاء ذكي', icon: Sparkles },
  ];

  const handleTabClick = (tabId: Tab) => {
    triggerHaptic(10);
    setActiveTab(tabId);
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-gray-100 shadow-[0_-4px_20px_-5px_rgba(0,0,0,0.05)] pb-safe z-50">
      <div className="flex justify-around items-center h-[72px] max-w-md mx-auto px-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleTabClick(item.id)}
              className="group relative flex flex-col items-center justify-center w-full h-full outline-none select-none"
            >
              {/* Active Background Indicator (Pill) */}
              <div 
                className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-14 h-12 rounded-2xl bg-emerald-50 transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]
                ${isActive ? 'opacity-100 scale-100' : 'opacity-0 scale-50'}
                `}
              />

              {/* Icon */}
              <div className={`relative z-10 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]
                 ${isActive ? '-translate-y-1.5' : 'group-hover:-translate-y-1'}
              `}>
                <Icon
                  size={24}
                  className={`transition-all duration-300
                    ${isActive 
                      ? 'text-emerald-600 stroke-[2.5px]' 
                      : 'text-gray-400 group-hover:text-emerald-500 stroke-[2px]'}
                  `}
                />
              </div>

              {/* Label */}
              <span className={`relative z-10 text-[10px] font-bold mt-1 transition-all duration-300
                ${isActive 
                  ? 'text-emerald-700 translate-y-0 opacity-100' 
                  : 'text-gray-400 translate-y-1 group-hover:text-emerald-500 group-hover:translate-y-0'}
              `}>
                {item.label}
              </span>
              
               {/* Active Dot Indicator */}
              <div 
                className={`absolute bottom-2 w-1 h-1 rounded-full bg-emerald-500 transition-all duration-300 delay-75
                ${isActive ? 'opacity-100 scale-100' : 'opacity-0 scale-0'}
                `}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
};