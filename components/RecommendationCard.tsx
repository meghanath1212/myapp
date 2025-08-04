import React from 'react';
import type { StockRecommendation } from '../types';
import { ArrowTrendingUpIcon } from './icons/ArrowTrendingUpIcon';
import { ShieldCheckIcon } from './icons/ShieldCheckIcon';
import { CurrencyRupeeIcon } from './icons/CurrencyRupeeIcon';
import { ClockIcon } from './icons/ClockIcon';

interface RecommendationCardProps {
  recommendation: StockRecommendation;
  onSelectStock: (stock: StockRecommendation) => void;
}

const RecommendationCard: React.FC<RecommendationCardProps> = ({ recommendation, onSelectStock }) => {
  const isIntraday = recommendation.type === 'Intraday';
  const tagColor = isIntraday ? 'bg-blue-500/20 text-blue-300 border-blue-400' : 'bg-purple-500/20 text-purple-300 border-purple-400';
  const headerColor = isIntraday ? 'from-blue-900/50 to-gray-900' : 'from-purple-900/50 to-gray-900';

  return (
    <div 
      onClick={() => onSelectStock(recommendation)}
      className="bg-gray-800 rounded-xl shadow-2xl overflow-hidden border border-gray-700 hover:border-indigo-500 transition-all duration-300 transform hover:-translate-y-1 flex flex-col cursor-pointer group"
    >
      <div className={`p-4 bg-gradient-to-br ${headerColor}`}>
        <div className="flex justify-between items-center">
          <h3 className="text-xl font-bold text-white">{recommendation.symbol}</h3>
          <span className={`px-3 py-1 text-xs font-semibold rounded-full border ${tagColor}`}>
            {recommendation.type}
          </span>
        </div>
        <p className="text-sm text-gray-400 truncate">{recommendation.companyName}</p>
      </div>
      <div className="p-5 space-y-4 flex-grow flex flex-col">
        <div className="flex-grow">
            <h4 className="text-sm font-semibold text-indigo-400 mb-1">Rationale</h4>
            <p className="text-gray-300 text-sm">{recommendation.rationale}</p>
        </div>
        
        {recommendation.priceAsOf && (
          <div className="flex items-center justify-center text-xs text-gray-400 border-t border-b border-gray-700/50 py-2 my-2">
            <ClockIcon className="w-4 h-4 mr-2 text-gray-500 flex-shrink-0" />
            <span className="text-center">
              <span className="font-semibold text-gray-300">Analysis based on:</span> {recommendation.priceAsOf}
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
            <div className="bg-gray-700/50 p-2 rounded-lg">
                <p className="text-xs text-gray-400">Entry</p>
                <p className="font-semibold text-white flex items-center justify-center"><CurrencyRupeeIcon className="w-4 h-4 mr-1" />{recommendation.entryPrice}</p>
            </div>
            <div className="bg-green-900/50 p-2 rounded-lg">
                <p className="text-xs text-green-400">Target</p>
                <p className="font-semibold text-green-300 flex items-center justify-center"><ArrowTrendingUpIcon className="w-4 h-4 mr-1" />{recommendation.targetPrice}</p>
            </div>
            <div className="bg-red-900/50 p-2 rounded-lg">
                <p className="text-xs text-red-400">Stop Loss</p>
                <p className="font-semibold text-red-300 flex items-center justify-center"><ShieldCheckIcon className="w-4 h-4 mr-1" />{recommendation.stopLoss}</p>
            </div>
        </div>
      </div>
       <div className="p-2 bg-gray-900/50 mt-auto text-center text-xs text-indigo-400 group-hover:bg-indigo-900/50 transition-colors">
          Click to view chart and details
        </div>
    </div>
  );
};

export default RecommendationCard;
