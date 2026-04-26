import React from 'react';

type StatusBarProps = {
  icon: string;
  label: string;
  value: number;
  color: string;
};

const getTextColor = (color: string) => {
  switch (color) {
    case 'pink': return 'text-pink-600';
    case 'orange': return 'text-orange-600';
    case 'blue': return 'text-blue-600';
    default: return 'text-gray-600';
  }
};

const getBarColor = (color: string, value: number) => {
  if (value < 50) return 'bg-red-500';
  switch (color) {
    case 'pink': return 'bg-pink-500';
    case 'orange': return 'bg-orange-500';
    case 'blue': return 'bg-blue-500';
    default: return 'bg-gray-500';
  }
};

export const StatusBar: React.FC<StatusBarProps> = ({ icon, label, value, color }) => {
  const textColorClass = getTextColor(color);
  const barColorClass = getBarColor(color, value);

  return (
    <div className="bg-white/90 backdrop-blur-md px-3 py-2 md:px-4 md:py-3 rounded-2xl shadow-lg border-2 border-pink-300 flex flex-col gap-1 md:gap-2 w-40 md:w-48 mb-1 md:mb-2">
      <div className={`${textColorClass} font-bold text-xs md:text-sm flex items-center justify-between`}>
        <span className="flex items-center gap-1">
          {icon} {label}
        </span>
        <span>{value}%</span>
      </div>
      <div className="w-full h-2 md:h-2.5 bg-gray-200 rounded-full overflow-hidden">
        <div className={`h-full transition-all duration-500 ${barColorClass}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
};
