import React from 'react';
import { Tower, PlayerType } from '../types';
import { Castle, Crown } from 'lucide-react';

interface Props {
  tower: Tower;
}

export const TowerComponent: React.FC<Props> = ({ tower }) => {
  const isHuman = tower.owner === PlayerType.HUMAN;
  const isKing = tower.type === 'KING';
  const size = isKing ? 50 : 40;

  return (
    <div
      className="absolute flex flex-col items-center justify-center"
      style={{
        left: tower.x,
        top: tower.y,
        width: size,
        height: size,
        transform: 'translate(-50%, -50%)',
        zIndex: 5
      }}
    >
      {/* Health Bar */}
      <div className="absolute -top-4 w-12 h-1.5 bg-gray-800 rounded overflow-hidden border border-gray-600">
        <div 
          className={`h-full ${isHuman ? 'bg-blue-400' : 'bg-red-500'}`} 
          style={{ width: `${(tower.hp / tower.maxHp) * 100}%` }}
        />
      </div>

      <div className={`
        relative w-full h-full flex items-center justify-center rounded-lg shadow-lg border-2
        ${isHuman ? 'bg-blue-800 border-blue-400 text-blue-100' : 'bg-red-800 border-red-400 text-red-100'}
      `}>
        {isKing ? <Crown size={28} /> : <Castle size={20} />}
      </div>
      
      {/* Range indicator on hover could go here, but omitted for mobile cleanliness */}
    </div>
  );
};
