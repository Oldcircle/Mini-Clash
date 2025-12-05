import React from 'react';
import { CardType } from '../types';
import { CARDS } from '../constants';

interface Props {
  hand: CardType[];
  selectedCard: CardType | null;
  elixir: number;
  onSelect: (card: CardType) => void;
  nextCard: CardType;
}

export const CardHand: React.FC<Props> = ({ hand, selectedCard, elixir, onSelect, nextCard }) => {
  return (
    <div className="flex flex-row items-end justify-center gap-2 p-2 bg-gray-800/90 backdrop-blur-sm border-t border-gray-700 w-full select-none pb-6">
      
      {/* Next Card Preview */}
      <div className="hidden sm:flex flex-col items-center mr-4 opacity-70 scale-75">
        <span className="text-[10px] text-gray-400 uppercase tracking-widest mb-1">Next</span>
        <div className="w-12 h-16 bg-gray-700 rounded border border-gray-600 flex items-center justify-center grayscale">
           <span className="text-xl">{CARDS[nextCard].icon}</span>
        </div>
      </div>

      {hand.map((cardType, idx) => {
        const card = CARDS[cardType];
        const canAfford = elixir >= card.cost;
        const isSelected = selectedCard === cardType;

        return (
          <button
            key={`${cardType}-${idx}`}
            onClick={() => canAfford && onSelect(cardType)}
            disabled={!canAfford}
            className={`
              relative w-16 h-20 sm:w-20 sm:h-24 rounded-lg border-2 flex flex-col items-center justify-between p-1 transition-all duration-150 active:scale-95
              ${isSelected ? 'border-yellow-400 -translate-y-4 shadow-xl shadow-yellow-900/50 z-10' : 'border-gray-600 hover:border-gray-400'}
              ${canAfford ? 'bg-gray-700 opacity-100 cursor-pointer' : 'bg-gray-800 opacity-50 cursor-not-allowed grayscale'}
            `}
          >
            {/* Elixir Cost */}
            <div className="absolute -top-2 -left-2 w-6 h-6 rounded-full bg-purple-600 border border-purple-300 flex items-center justify-center text-xs font-bold text-white shadow-sm z-20">
              {card.cost}
            </div>

            {/* Icon */}
            <div className="flex-1 flex items-center justify-center text-3xl sm:text-4xl filter drop-shadow-sm">
              {card.icon}
            </div>

            {/* Name */}
            <div className="text-[10px] sm:text-xs text-center leading-tight w-full font-medium truncate px-1 text-gray-200">
              {card.name}
            </div>
          </button>
        );
      })}
    </div>
  );
};