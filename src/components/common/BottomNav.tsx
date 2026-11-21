import React from 'react';
import { LayoutDashboard, Radio, PlusCircle, History, BarChart2 } from 'lucide-react';
import { useCricket } from '../../context/CricketContext';

interface BottomNavProps {
  currentView: string;
  onNavigate: (view: string) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ currentView, onNavigate }) => {
  const { activeMatch } = useCricket();

  const items = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'scoring', label: 'Live', icon: Radio, highlight: Boolean(activeMatch) },
    { id: 'new-match', label: 'New Match', icon: PlusCircle, isCta: true },
    { id: 'history', label: 'History', icon: History },
    { id: 'stats-overview', label: 'Stats', icon: BarChart2 }
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-surface-card/95 backdrop-blur-lg border-t border-border-custom py-1.5 px-3 md:hidden">
      <div className="flex items-center justify-around">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;

          if (item.isCta) {
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className="flex flex-col items-center justify-center -mt-5 bg-primary text-white w-12 h-12 rounded-full shadow-lg shadow-primary/30 border-2 border-surface-card active:scale-95 transition-transform"
                aria-label="Create New Match"
              >
                <PlusCircle className="w-6 h-6" />
              </button>
            );
          }

          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`flex flex-col items-center py-1 px-2 relative transition-colors ${
                isActive ? 'text-primary' : 'text-text-muted hover:text-text'
              }`}
            >
              <Icon className="w-5 h-5 mb-0.5" />
              <span className="text-[10px] font-semibold">{item.label}</span>
              {item.highlight && (
                <span className="absolute top-1 right-3 w-1.5 h-1.5 rounded-full bg-primary animate-ping" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
