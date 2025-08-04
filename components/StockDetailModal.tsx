import React from 'react';
import type { StockRecommendation } from '../types';
import TradingViewWidget from './TradingViewWidget';
import { XMarkIcon } from './icons/XMarkIcon';
import { ArrowsRightLeftIcon } from './icons/ArrowsRightLeftIcon';
import { CurrencyRupeeIcon } from './icons/CurrencyRupeeIcon';
import { ArrowTrendingUpIcon } from './icons/ArrowTrendingUpIcon';
import { ShieldCheckIcon } from './icons/ShieldCheckIcon';

interface StockDetailModalProps {
  stock: StockRecommendation;
  onClose: () => void;
  onInitiateTrade: (symbol: string) => void;
  isInPortfolio: boolean;
}

const StockDetailModal: React.FC<StockDetailModalProps> = ({ stock, onClose, onInitiateTrade, isInPortfolio }) => {
  const isIntraday = stock.type === 'Intraday';
  const tagColor = isIntraday ? 'bg-blue-500/20 text-blue-300 border-blue-400' : 'bg-purple-500/20 text-purple-300 border-purple-400';
  const buttonColor = isInPortfolio 
    ? "bg-gray-600 text-gray-400 cursor-default" 
    : "bg-green-600 hover:bg-green-700 focus:ring-green-500 text-white";

  return (
    <div
      className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}
      aria-modal="true"
      role="dialog"
    >
      <div
        className="bg-gray-800 border border-gray-700 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col animate-fade-in-up"
        onClick={(e) => e.stopPropagation()} // Prevent closing modal when clicking inside
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-700 flex-shrink-0">
          <div>
            <h2 className="text-2xl font-bold text-white">{stock.symbol}</h2>
            <p className="text-sm text-gray-400">{stock.companyName}</p>
          </div>
          <div className="flex items-center space-x-4">
            <span className={`px-3 py-1 text-xs font-semibold rounded-full border ${tagColor}`}>
              {stock.type}
            </span>
            <button onClick={onClose} className="text-gray-400 hover:text-white" aria-label="Close">
              <XMarkIcon className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-grow overflow-y-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Chart */}
          <div className="lg:col-span-2 h-[400px] lg:h-auto bg-gray-900 rounded-lg">
            <TradingViewWidget symbol={stock.symbol} />
          </div>

          {/* Details */}
          <div className="space-y-6">
            <div>
              <h4 className="text-md font-semibold text-indigo-400 mb-2">AI Rationale</h4>
              <p className="text-gray-300 text-sm">{stock.rationale}</p>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="bg-gray-700/50 p-3 rounded-lg">
                  <p className="text-xs text-gray-400">Entry</p>
                  <p className="font-semibold text-white flex items-center justify-center mt-1"><CurrencyRupeeIcon className="w-4 h-4 mr-1" />{stock.entryPrice}</p>
              </div>
              <div className="bg-green-900/50 p-3 rounded-lg">
                  <p className="text-xs text-green-400">Target</p>
                  <p className="font-semibold text-green-300 flex items-center justify-center mt-1"><ArrowTrendingUpIcon className="w-4 h-4 mr-1" />{stock.targetPrice}</p>
              </div>
              <div className="bg-red-900/50 p-3 rounded-lg">
                  <p className="text-xs text-red-400">Stop Loss</p>
                  <p className="font-semibold text-red-300 flex items-center justify-center mt-1"><ShieldCheckIcon className="w-4 h-4 mr-1" />{stock.stopLoss}</p>
              </div>
            </div>
             <p className="text-xs text-gray-500 text-center pt-4 border-t border-gray-700">
                <span className="font-semibold">Analysis based on:</span> {stock.priceAsOf}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-gray-900/50 border-t border-gray-700 flex-shrink-0 flex justify-end">
          <button
            onClick={() => onInitiateTrade(stock.symbol)}
            disabled={isInPortfolio}
            className={`flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 transition-colors ${buttonColor}`}
          >
            <ArrowsRightLeftIcon className="w-5 h-5 mr-3" />
            {isInPortfolio ? 'Already in Portfolio' : 'Initiate Trade'}
          </button>
        </div>
      </div>
       <style>{`
        @keyframes fade-in-up {
            from {
                opacity: 0;
                transform: translateY(20px) scale(0.95);
            }
            to {
                opacity: 1;
                transform: translateY(0) scale(1);
            }
        }
        .animate-fade-in-up {
            animation: fade-in-up 0.3s ease-out forwards;
        }
      `}</style>
    </div>
  );
};

export default StockDetailModal;
