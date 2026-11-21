import React from 'react';

interface JokerBadgeProps {
  size?: 'xs' | 'sm' | 'md';
  showIconOnly?: boolean;
  className?: string;
}

export const JokerBadge: React.FC<JokerBadgeProps> = ({
  size = 'sm',
  showIconOnly = false,
  className = ''
}) => {
  if (showIconOnly) {
    return (
      <span
        title="Joker Player (Eligible for both teams)"
        className={`inline-flex items-center justify-center rounded-md bg-purple-950/80 border border-purple-500/50 text-purple-300 font-bold select-none ${
          size === 'xs' ? 'w-4 h-4 text-[10px]' : size === 'md' ? 'w-6 h-6 text-sm' : 'w-5 h-5 text-xs'
        } ${className}`}
      >
        🃏
      </span>
    );
  }

  const sizeClasses =
    size === 'xs'
      ? 'text-[9px] px-1.5 py-0.5 gap-1'
      : size === 'md'
      ? 'text-xs px-2.5 py-1 gap-1.5 font-extrabold'
      : 'text-[10px] px-2 py-0.5 gap-1 font-bold';

  return (
    <span
      title="Joker Player – Plays for both Team A & Team B"
      className={`inline-flex items-center rounded-md bg-purple-950/90 border border-purple-500/50 text-purple-300 tracking-wide uppercase select-none shadow-sm shadow-purple-950/50 ${sizeClasses} ${className}`}
    >
      <span className="text-[11px] leading-none">🃏</span>
      <span className="font-mono">JOKER</span>
    </span>
  );
};
