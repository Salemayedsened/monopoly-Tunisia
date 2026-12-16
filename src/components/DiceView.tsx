import React from 'react';

interface DiceViewProps {
  dice: [number, number];
  rolling?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const PIP_LAYOUTS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

export const DiceView: React.FC<DiceViewProps> = ({ dice, rolling = false, size = 'md' }) => {
  const boxSize =
    size === 'sm' ? 'w-8 h-8 p-1.5 rounded-lg' : size === 'lg' ? 'w-12 h-12 p-2 rounded-xl' : 'w-10 h-10 p-1.5 rounded-xl';
  const pipSize = size === 'sm' ? 'w-1.5 h-1.5' : size === 'lg' ? 'w-2 h-2' : 'w-1.5 h-1.5';

  return (
    <div className={`inline-flex items-center gap-2 ${rolling ? 'animate-dice-shake' : ''}`}>
      {dice.map((val, idx) => {
        const activePips = PIP_LAYOUTS[val] ?? PIP_LAYOUTS[1];
        return (
          <div
            key={idx}
            className={`${boxSize} bg-[#FFFDF8] border border-[#C58B2A]/45 shadow-md grid grid-cols-3 grid-rows-3 place-items-center`}
          >
            {Array.from({ length: 9 }).map((_, cell) => (
              <span
                key={cell}
                className={`${pipSize} rounded-full transition-opacity ${
                  activePips.includes(cell)
                    ? val === 1
                      ? 'bg-[#C8102E]'
                      : 'bg-slate-900'
                    : 'opacity-0'
                }`}
              />
            ))}
          </div>
        );
      })}
    </div>
  );
};
