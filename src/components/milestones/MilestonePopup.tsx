import React, { useEffect } from 'react';
import { MilestoneEvent } from '../../engine/milestoneDetector';
import confetti from 'canvas-confetti';
import { X, Sparkles, Award, Trophy } from 'lucide-react';

interface MilestonePopupProps {
  milestone: MilestoneEvent | null;
  onDismiss: () => void;
}

export const MilestonePopup: React.FC<MilestonePopupProps> = ({ milestone, onDismiss }) => {
  useEffect(() => {
    if (milestone) {
      // Confetti explosion
      confetti({
        particleCount: 80,
        spread: 90,
        origin: { y: 0.5 }
      });

      // Auto dismiss after 6 seconds
      const timer = setTimeout(() => {
        onDismiss();
      }, 6000);

      return () => clearTimeout(timer);
    }
  }, [milestone]);

  if (!milestone) return null;

  return (
    <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 w-full max-w-sm px-4 animate-in fade-in slide-in-from-top-6 duration-300">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-amber-600 via-primary to-amber-500 p-[2px] shadow-2xl">
        <div className="rounded-[22px] bg-[#0A0D14] p-4 flex items-center gap-3.5 relative">
          {/* Badge Icon */}
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center text-2xl shadow-lg shrink-0">
            {milestone.badge}
          </div>

          <div className="flex-1 pr-4">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-400 block">
              {milestone.title}
            </span>
            <h4 className="text-sm font-extrabold text-white leading-tight">
              {milestone.playerName}
            </h4>
            <p className="text-[11px] text-gray-300 mt-0.5 leading-snug">
              {milestone.details}
            </p>
          </div>

          {/* Close button */}
          <button
            onClick={onDismiss}
            className="absolute top-3 right-3 text-gray-400 hover:text-white p-1 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

