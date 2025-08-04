
import React from 'react';
import type { ClosedTrade } from '../types';
import { ArchiveBoxIcon } from './icons/ArchiveBoxIcon';
import { CurrencyRupeeIcon } from './icons/CurrencyRupeeIcon';
import { ArrowUpIcon } from './icons/ArrowUpIcon';
import { ArrowDownIcon } from './icons/ArrowDownIcon';

interface TradeHistoryProps {
  trades: ClosedTrade[];
}

const TradeHistory: React.FC<TradeHistoryProps> = ({ trades }) => {
  if (trades.length === 0) {
    return null; // Don't render anything if the history is empty
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
    });
  };

  return (
    <div className="mb-8 p-4 bg-gray-800/50 border border-gray-700/50 rounded-lg">
      <h2 className="text-xl font-semibold text-yellow-400 mb-4 flex items-center">
        <ArchiveBoxIcon className="w-6 h-6 mr-3" />
        Trade History
      </h2>
      <div className="overflow-x-auto">
        <table className="min-w-full text-sm text-left text-gray-300">
          <thead className="text-xs text-gray-400 uppercase bg-gray-700/50">
            <tr>
              <th scope="col" className="px-4 py-3">Symbol</th>
              <th scope="col" className="px-4 py-3 text-right">Entry Price</th>
              <th scope="col" className="px-4 py-3 text-right">Exit Price</th>
              <th scope="col" className="px-4 py-3 text-right">P/L (INR)</th>
              <th scope="col" className="px-4 py-3 text-center">Dates</th>
            </tr>
          </thead>
          <tbody>
            {trades.map((trade) => (
              <tr key={trade.id} className="border-b border-gray-700/50">
                <th scope="row" className="px-4 py-4 font-medium text-white whitespace-nowrap">
                  {trade.symbol}
                </th>
                <td className="px-4 py-4 font-mono text-right">
                  ₹{parseFloat(trade.entryPrice).toFixed(2)}
                </td>
                <td className="px-4 py-4 font-mono text-right">
                  ₹{parseFloat(trade.exitPrice).toFixed(2)}
                </td>
                <td className={`px-4 py-4 font-mono text-right font-bold ${trade.pnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  <span className="flex items-center justify-end">
                    {trade.pnl >= 0 ? <ArrowUpIcon className="w-4 h-4 mr-1" /> : <ArrowDownIcon className="w-4 h-4 mr-1" />}
                    {trade.pnl.toFixed(2)}
                  </span>
                </td>
                <td className="px-4 py-4 text-center text-xs">
                  {formatDate(trade.purchaseDate)} - {formatDate(trade.sellDate)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default TradeHistory;
