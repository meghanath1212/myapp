
import React from 'react';
import type { PortfolioItem } from '../types';
import { BriefcaseIcon } from './icons/BriefcaseIcon';
import { CurrencyRupeeIcon } from './icons/CurrencyRupeeIcon';
import { ArrowUpIcon } from './icons/ArrowUpIcon';
import { ArrowDownIcon } from './icons/ArrowDownIcon';
import { RefreshIcon } from './icons/RefreshIcon';


interface PortfolioProps {
  portfolio: PortfolioItem[];
  onSell: (id: string) => void;
  sellingId: string | null;
}

const Portfolio: React.FC<PortfolioProps> = ({ portfolio, onSell, sellingId }) => {
  if (portfolio.length === 0) {
    return null; // Don't render anything if the portfolio is empty
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    });
  }

  return (
    <div className="mb-8 p-4 bg-gray-800 border border-gray-700 rounded-lg shadow-lg">
      <h2 className="text-xl font-semibold text-green-400 mb-4 flex items-center">
        <BriefcaseIcon className="w-6 h-6 mr-3" />
        My Paper Portfolio
      </h2>
      <div className="overflow-x-auto">
        <table className="min-w-full text-sm text-left text-gray-300">
          <thead className="text-xs text-gray-400 uppercase bg-gray-700/50">
            <tr>
              <th scope="col" className="px-4 py-3">Symbol</th>
              <th scope="col" className="px-4 py-3 text-right">Entry Price</th>
              <th scope="col" className="px-4 py-3 text-right">Current Price</th>
              <th scope="col" className="px-4 py-3 text-right">P/L (INR)</th>
              <th scope="col" className="px-4 py-3 text-center">Date</th>
              <th scope="col" className="px-4 py-3 text-center">Action</th>
            </tr>
          </thead>
          <tbody>
            {portfolio.map((item) => (
              <tr key={item.id} className="border-b border-gray-700 hover:bg-gray-700/40">
                <th scope="row" className="px-4 py-4 font-medium text-white whitespace-nowrap">
                  {item.symbol}
                   <span className={`block text-xs font-normal ${item.type === 'Intraday' ? 'text-blue-400' : 'text-purple-400'}`}>
                    {item.type}
                  </span>
                </th>
                <td className="px-4 py-4 font-mono text-right flex items-center justify-end">
                  <CurrencyRupeeIcon className="w-4 h-4 mr-1"/>{parseFloat(item.entryPrice).toFixed(2)}
                </td>
                 <td className="px-4 py-4 font-mono text-right">
                  {item.currentPrice ? `₹${parseFloat(item.currentPrice).toFixed(2)}` : <span className="text-gray-500">...</span>}
                </td>
                <td className={`px-4 py-4 font-mono text-right font-bold ${item.pnl === undefined ? 'text-gray-500' : item.pnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                   {item.pnl !== undefined ? (
                    <span className="flex items-center justify-end">
                        {item.pnl >= 0 ? <ArrowUpIcon className="w-4 h-4 mr-1"/> : <ArrowDownIcon className="w-4 h-4 mr-1"/>}
                        {item.pnl.toFixed(2)}
                    </span>
                   ) : '...'}
                </td>
                <td className="px-4 py-4 text-center">{formatDate(item.purchaseDate)}</td>
                <td className="px-4 py-4 text-center">
                  <button
                    onClick={() => onSell(item.id)}
                    disabled={sellingId === item.id}
                    className="font-medium text-red-500 hover:text-red-400 hover:underline disabled:text-gray-500 disabled:cursor-wait disabled:no-underline flex items-center justify-center mx-auto"
                  >
                    {sellingId === item.id ? <RefreshIcon className="w-4 h-4 mr-1 animate-spin"/> : null}
                    {sellingId === item.id ? 'Selling...' : 'Sell'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Portfolio;