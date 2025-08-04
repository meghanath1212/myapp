import React, { useState, useEffect, useCallback, useMemo } from 'react';
import type { PortfolioItem, ClosedTrade, StockRecommendation } from '../types';
import { BriefcaseIcon } from './icons/BriefcaseIcon';
import { ArchiveBoxIcon } from './icons/ArchiveBoxIcon';
import { PlusCircleIcon } from './icons/PlusCircleIcon';
import { CurrencyRupeeIcon } from './icons/CurrencyRupeeIcon';
import { ArrowUpIcon } from './icons/ArrowUpIcon';
import { ArrowDownIcon } from './icons/ArrowDownIcon';
import { RefreshIcon } from './icons/RefreshIcon';
import { LockClosedIcon } from './icons/LockClosedIcon';

type TerminalTab = 'positions' | 'order' | 'history';
type MarketStatus = 'OPEN' | 'CLOSED';

interface TradingTerminalProps {
  portfolio: PortfolioItem[];
  closedTrades: ClosedTrade[];
  onBuy: (tradeDetails: Omit<PortfolioItem, 'id' | 'purchaseDate'>) => void;
  onSell: (id: string) => Promise<string | undefined>;
  onRefreshPrices: () => void;
  isPortfolioLoading: boolean;
  portfolioLastUpdated: Date | null;
  fetchStockDetails: (symbol: string) => Promise<{ companyName: string, currentPrice: string }>;
  activeTab: TerminalTab;
  setActiveTab: (tab: TerminalTab) => void;
  initialTradeSymbol: string;
  setInitialTradeSymbol: (symbol: string) => void;
  marketStatus: MarketStatus;
}

const TradingTerminal: React.FC<TradingTerminalProps> = (props) => {
  const {
    portfolio, closedTrades, onBuy, onSell, onRefreshPrices, isPortfolioLoading, portfolioLastUpdated,
    fetchStockDetails, activeTab, setActiveTab, initialTradeSymbol, setInitialTradeSymbol, marketStatus
  } = props;
  
  const [sellingId, setSellingId] = useState<string | null>(null);

  const handleSell = async (id: string) => {
    setSellingId(id);
    await onSell(id);
    setSellingId(null);
  };

  const tabs: { id: TerminalTab; name: string; icon: React.FC<React.SVGProps<SVGSVGElement>> }[] = [
    { id: 'positions', name: `Open Positions (${portfolio.length})`, icon: BriefcaseIcon },
    { id: 'order', name: 'Place Order', icon: PlusCircleIcon },
    { id: 'history', name: `Trade History (${closedTrades.length})`, icon: ArchiveBoxIcon },
  ];

  return (
    <div className="bg-gray-800/50 border border-gray-700 rounded-lg shadow-2xl mb-8">
      <div className="border-b border-gray-700">
        <nav className="flex space-x-2 p-2" aria-label="Tabs">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`
                ${activeTab === tab.id ? 'bg-indigo-600 text-white' : 'text-gray-300 hover:bg-gray-700 hover:text-white'}
                flex items-center rounded-md px-3 py-2 text-sm font-medium transition-colors
              `}
              aria-current={activeTab === tab.id ? 'page' : undefined}
            >
              <tab.icon className="-ml-0.5 mr-2 h-5 w-5" aria-hidden="true" />
              {tab.name}
            </button>
          ))}
        </nav>
      </div>

      <div className="p-4 md:p-6">
        {activeTab === 'positions' && (
          <OpenPositionsTab 
            portfolio={portfolio} 
            onSell={handleSell} 
            sellingId={sellingId} 
            onRefreshPrices={onRefreshPrices}
            isLoading={isPortfolioLoading}
            lastUpdated={portfolioLastUpdated}
            marketStatus={marketStatus}
          />
        )}
        {activeTab === 'order' && (
          <PlaceOrderTab 
            fetchStockDetails={fetchStockDetails} 
            onBuy={onBuy}
            onSell={onSell}
            portfolio={portfolio}
            initialSymbol={initialTradeSymbol}
            setInitialSymbol={setInitialTradeSymbol}
            marketStatus={marketStatus}
          />
        )}
        {activeTab === 'history' && <TradeHistoryTab trades={closedTrades} />}
      </div>
    </div>
  );
};


// --- Open Positions Tab ---
const OpenPositionsTab: React.FC<{
  portfolio: PortfolioItem[],
  onSell: (id: string) => void,
  sellingId: string | null,
  onRefreshPrices: () => void;
  isLoading: boolean;
  lastUpdated: Date | null;
  marketStatus: MarketStatus;
}> = ({ portfolio, onSell, sellingId, onRefreshPrices, isLoading, lastUpdated, marketStatus }) => {

  const [flashingItems, setFlashingItems] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (isLoading || marketStatus === 'CLOSED') return;
    
    setFlashingItems(new Set(portfolio.map(p => p.id)));
    const timer = setTimeout(() => setFlashingItems(new Set()), 1000); // Flash for 1 second
    return () => clearTimeout(timer);
  }, [portfolio, isLoading, marketStatus]);


  const formatDate = (dateString: string) => new Date(dateString).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  if (portfolio.length === 0) {
    return <p className="text-gray-400 text-center py-8">You have no open positions. Place an order to get started!</p>;
  }
  
  return (
    <div>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-4">
            <div className="flex items-center">
                 <div className={`flex items-center px-3 py-1 rounded-full text-sm font-bold mr-4 ${marketStatus === 'OPEN' ? 'bg-green-500/20 text-green-300' : 'bg-red-500/20 text-red-300'}`}>
                    <span className={`w-2 h-2 rounded-full mr-2 ${marketStatus === 'OPEN' ? 'bg-green-400 animate-pulse' : 'bg-red-400'}`}></span>
                    MARKET {marketStatus}
                </div>
                <h3 className="text-lg font-semibold text-white">Your Open Positions</h3>
            </div>
            <div className="flex items-center space-x-4">
                {lastUpdated && <span className="text-xs text-gray-500">Last updated: {lastUpdated.toLocaleTimeString()}</span>}
                <button 
                    onClick={onRefreshPrices} 
                    disabled={isLoading}
                    className="flex items-center text-sm px-3 py-1.5 border border-indigo-500 text-indigo-400 rounded-md hover:bg-indigo-500/20 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                    <RefreshIcon className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
                    {isLoading ? 'Refreshing...' : 'Refresh Prices'}
                </button>
            </div>
        </div>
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
            {portfolio.map((item) => {
              const pnlClass = item.pnl === undefined ? 'text-gray-500' : item.pnl >= 0 ? 'text-green-400' : 'text-red-400';
              const flashClass = flashingItems.has(item.id) ? (item.pnl >= 0 ? 'bg-green-500/20' : 'bg-red-500/20') : '';

              return (
              <tr key={item.id} className="border-b border-gray-700 hover:bg-gray-700/40">
                <th scope="row" className="px-4 py-4 font-medium text-white whitespace-nowrap">
                  {item.symbol}
                   <span className={`block text-xs font-normal ${item.type === 'Intraday' ? 'text-blue-400' : 'text-purple-400'}`}>
                    {item.type}
                  </span>
                </th>
                <td className="px-4 py-4 font-mono text-right">₹{parseFloat(item.entryPrice).toFixed(2)}</td>
                <td className={`px-4 py-4 font-mono text-right transition-colors duration-500 ${flashClass}`}>
                  {item.currentPrice ? `₹${parseFloat(item.currentPrice).toFixed(2)}` : <span className="text-gray-500">...</span>}
                </td>
                <td className={`px-4 py-4 font-mono text-right font-bold transition-colors duration-500 ${pnlClass} ${flashClass}`}>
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
                    disabled={sellingId === item.id || marketStatus === 'CLOSED'}
                    className="font-medium text-red-500 hover:text-red-400 hover:underline disabled:text-gray-500 disabled:cursor-not-allowed disabled:no-underline flex items-center justify-center mx-auto"
                    title={marketStatus === 'CLOSED' ? "Trading is disabled while market is closed" : "Sell Position"}
                  >
                    {sellingId === item.id && <RefreshIcon className="w-4 h-4 mr-1 animate-spin"/>}
                    {sellingId === item.id ? 'Selling...' : 'Sell'}
                  </button>
                </td>
              </tr>
            )})}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// --- Place Order Tab ---
const PlaceOrderTab: React.FC<{
    fetchStockDetails: (symbol: string) => Promise<{ companyName: string, currentPrice: string }>;
    onBuy: (tradeDetails: Omit<PortfolioItem, 'id' | 'purchaseDate'>) => void;
    onSell: (id: string) => Promise<string | undefined>;
    portfolio: PortfolioItem[];
    initialSymbol: string;
    setInitialSymbol: (symbol: string) => void;
    marketStatus: MarketStatus;
}> = ({ fetchStockDetails, onBuy, onSell, portfolio, initialSymbol, setInitialSymbol, marketStatus }) => {
    const [symbol, setSymbol] = useState('');
    const [action, setAction] = useState<'Buy' | 'Sell'>('Buy');
    const [tradeType, setTradeType] = useState<'Intraday' | 'BTST'>('Intraday');
    const [details, setDetails] = useState<{ companyName: string; currentPrice: string } | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const ownedStock = useMemo(() => portfolio.find(s => s.symbol.toUpperCase() === symbol.toUpperCase()), [portfolio, symbol]);

    const getDetails = useCallback(async (stockSymbol: string) => {
        if (!stockSymbol) return;
        setIsLoading(true);
        setError('');
        setDetails(null);
        try {
            const result = await fetchStockDetails(stockSymbol.toUpperCase());
            setDetails(result);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An unknown error occurred.');
        } finally {
            setIsLoading(false);
        }
    }, [fetchStockDetails]);
    
    useEffect(() => {
        if (initialSymbol) {
            setSymbol(initialSymbol);
            getDetails(initialSymbol);
            setInitialSymbol(''); // Reset after use
        }
    }, [initialSymbol, getDetails, setInitialSymbol]);

    if (marketStatus === 'CLOSED') {
        return (
            <div className="text-center py-10 px-4 bg-gray-900/30 rounded-lg">
                <LockClosedIcon className="mx-auto h-12 w-12 text-yellow-500" />
                <h3 className="mt-4 text-lg font-semibold text-yellow-400">Trading is Currently Closed</h3>
                <p className="mt-2 text-gray-400">
                    You can place new orders or manage positions when the market re-opens.
                    <br />
                    (Trading Hours: 9:15 AM - 3:30 PM IST, Mon-Fri)
                </p>
            </div>
        );
    }

    const handleSymbolChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newSymbol = e.target.value;
        setSymbol(newSymbol);
        setError('');
        setDetails(null);
    };

    const handleFormSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (action === 'Buy') {
            if (!details || !symbol) {
                setError("Please fetch stock details first.");
                return;
            }
            const buyTrade: Omit<PortfolioItem, 'id' | 'purchaseDate'> = {
                symbol: symbol.toUpperCase(),
                companyName: details.companyName,
                entryPrice: details.currentPrice,
                type: tradeType,
                // These are placeholders for manual trades
                rationale: `Manually placed ${tradeType} trade.`,
                targetPrice: 'N/A',
                stopLoss: 'N/A',
                priceAsOf: `₹${details.currentPrice} at time of trade.`
            };
            onBuy(buyTrade);
        } else { // Sell
            if (!ownedStock) {
                setError("You do not own this stock to sell.");
                return;
            }
            setIsLoading(true);
            const sellError = await onSell(ownedStock.id);
            if (sellError) {
                setError(sellError);
            }
            setIsLoading(false);
        }
        // Reset form
        setSymbol('');
        setDetails(null);
    };

    return (
        <div className="max-w-md mx-auto">
            <form onSubmit={handleFormSubmit} className="space-y-6">
                <div>
                    <label htmlFor="symbol" className="block text-sm font-medium text-gray-300">Stock Symbol (e.g., TATASTEEL)</label>
                    <div className="mt-1 flex rounded-md shadow-sm">
                        <input
                            type="text"
                            name="symbol"
                            id="symbol"
                            value={symbol}
                            onChange={handleSymbolChange}
                            onBlur={(e) => getDetails(e.target.value)}
                            className="flex-1 block w-full min-w-0 rounded-none rounded-l-md bg-gray-900 border-gray-600 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm placeholder-gray-500 text-white"
                            placeholder="Enter symbol and tab out"
                            required
                        />
                         <button type="button" onClick={() => getDetails(symbol)} disabled={isLoading || !symbol} className="inline-flex items-center px-3 rounded-r-md border border-l-0 border-gray-600 bg-gray-700 text-gray-300 text-sm disabled:opacity-50">
                             {isLoading ? <RefreshIcon className="w-4 h-4 animate-spin"/> : 'Fetch'}
                         </button>
                    </div>
                </div>

                {error && <p className="text-sm text-red-400">{error}</p>}
                
                {details && (
                    <div className="p-4 bg-gray-700/50 rounded-lg text-center">
                        <p className="font-bold text-white">{details.companyName}</p>
                        <p className="text-sm text-gray-400">Current Price: <span className="font-mono text-lg text-indigo-400">₹{details.currentPrice}</span></p>
                    </div>
                )}

                <fieldset>
                    <legend className="text-sm font-medium text-gray-300">Action</legend>
                    <div className="mt-2 grid grid-cols-2 gap-3">
                       <RadioOption id="buy" label="Buy" checked={action === 'Buy'} onChange={() => setAction('Buy')} />
                       <RadioOption id="sell" label="Sell" checked={action === 'Sell'} onChange={() => setAction('Sell')} disabled={!ownedStock} />
                    </div>
                </fieldset>
                
                {action === 'Buy' && (
                     <fieldset>
                        <legend className="text-sm font-medium text-gray-300">Trade Type</legend>
                        <div className="mt-2 grid grid-cols-2 gap-3">
                           <RadioOption id="intraday" label="Intraday" checked={tradeType === 'Intraday'} onChange={() => setTradeType('Intraday')} />
                           <RadioOption id="btst" label="BTST" checked={tradeType === 'BTST'} onChange={() => setTradeType('BTST')} />
                        </div>
                    </fieldset>
                )}


                <button type="submit" disabled={isLoading || (action === 'Buy' && !details) || (action === 'Sell' && !ownedStock) } className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-gray-500 disabled:cursor-not-allowed">
                    {isLoading ? 'Executing...' : `Confirm ${action}`}
                </button>
            </form>
        </div>
    );
};

const RadioOption: React.FC<{id: string, label: string, checked: boolean, onChange: () => void, disabled?: boolean}> = ({id, label, checked, onChange, disabled=false}) => (
    <div 
        onClick={() => !disabled && onChange()}
        className={`
        ${checked ? 'bg-indigo-600 border-transparent text-white' : 'bg-gray-800 border-gray-600 text-gray-300'}
        ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:bg-indigo-500'}
        border rounded-md py-3 px-3 flex items-center justify-center text-sm font-medium uppercase transition-all
    `}>
        <input id={id} name="action" type="radio" checked={checked} onChange={onChange} disabled={disabled} className="sr-only" />
        <label htmlFor={id} className="cursor-pointer">{label}</label>
    </div>
);


// --- Trade History Tab ---
const TradeHistoryTab: React.FC<{ trades: ClosedTrade[] }> = ({ trades }) => {
  const formatDate = (dateString: string) => new Date(dateString).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });

  if (trades.length === 0) {
    return <p className="text-gray-400 text-center py-8">You have no closed trades yet.</p>;
  }

  return (
    <div>
      <h3 className="text-lg font-semibold text-white mb-4">Completed Trades</h3>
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
                <th scope="row" className="px-4 py-4 font-medium text-white whitespace-nowrap">{trade.symbol}</th>
                <td className="px-4 py-4 font-mono text-right">₹{parseFloat(trade.entryPrice).toFixed(2)}</td>
                <td className="px-4 py-4 font-mono text-right">₹{parseFloat(trade.exitPrice).toFixed(2)}</td>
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

export default TradingTerminal;