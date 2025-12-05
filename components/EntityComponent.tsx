
import React from 'react';
import { Entity, PlayerType } from '../types';
import { CARDS } from '../constants';

interface Props {
  entity: Entity;
}

// NOTE: This component is currently unused in favor of Canvas rendering for performance.
// Kept for reference or future hybrid UI layers.

export const EntityComponent: React.FC<Props> = ({ entity }) => {
  const isHuman = entity.owner === PlayerType.HUMAN;
  const cardDef = CARDS[entity.type];
  
  // Size factor based on HP/Type
  const size = entity.maxHp > 1000 ? 40 : 24;
  
  return (
    <div
      className="absolute flex flex-col items-center justify-center transition-all duration-100 ease-linear pointer-events-none"
      style={{
        left: entity.x,
        top: entity.y,
        width: size,
        height: size,
        transform: 'translate(-50%, -50%)',
        zIndex: entity.isFlying ? 20 : 10 // Flying units appear above
      }}
    >
      {/* Health Bar */}
      <div className="absolute -top-3 w-8 h-1 bg-gray-700 rounded overflow-hidden">
        <div 
          className={`h-full ${isHuman ? 'bg-green-400' : 'bg-red-500'}`} 
          style={{ width: `${(entity.hp / entity.maxHp) * 100}%` }}
        />
      </div>

      {/* Unit Icon/Shape */}
      <div 
        className={`
          w-full h-full rounded-full flex items-center justify-center shadow-md border-2
          ${isHuman ? 'border-blue-400 bg-blue-600' : 'border-red-400 bg-red-600'}
          ${entity.state === 'ATTACK' ? 'animate-pulse' : ''}
          ${entity.isFlying ? 'shadow-xl -mt-2' : ''} 
        `}
      >
        <span className="text-xs select-none filter drop-shadow-md">
           {cardDef.icon}
        </span>
      </div>
    </div>
  );
};
