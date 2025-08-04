import React, { useState, useEffect, useCallback, useRef } from 'react';
import type { StockRecommendation, ApiResponse, PortfolioItem, ClosedTrade } from './types';
import { fetchStockRecommendations, fetchCurrentPriceForSymbol, fetchStockDetails } from './services/geminiService';
import { getMarketStatus } from './utils/marketUtils';
import Header from './components/Header';
import RecommendationCard from './components/RecommendationCard';
import TradingTerminal from './components/TradingTerminal';
import Disclaimer from './components/Disclaimer';
import { RefreshIcon } from './components/icons/RefreshIcon';
import SkeletonCard from './components/SkeletonCard';
import { ExternalLinkIcon } from './components/icons/ExternalLinkIcon';
import StockDetailModal from './components/StockDetailModal';

type TerminalTab = 'positions' | 'order' | 'history';
type MarketStatus = 'OPEN' | 'CLOSED';

const App: React.FC = () => {
  const [data, setData] = useState<ApiResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>([]);
  const [closedTrades, setClosedTrades] = useState<ClosedTrade[]>([]);
  const [marketStatus, setMarketStatus] = useState<MarketStatus>('CLOSED');
  const [selectedStock, setSelectedStock] = useState<StockRecommendation | null>(null);


  // State for trading terminal
  const [activeTab, setActiveTab] = useState<TerminalTab>('positions');
  const [tradeSymbol, setTradeSymbol] = useState<string>('');
  const [isPortfolioLoading, setIsPortfolioLoading] = useState<boolean>(false);
  const [portfolioLastUpdated, setPortfolioLastUpdated] = useState<Date | null>(null);
  
  const pollingRef = useRef<number | null>(null);

  const updatePortfolioPrices = useCallback(async (currentPortfolio: PortfolioItem[]) => {
      if (currentPortfolio.length === 0) return;
      setIsPortfolioLoading(true);
      const updatedPortfolio = await Promise.all(
          currentPortfolio.map(async (item) => {
              try {
                  const currentPriceStr = await fetchCurrentPriceForSymbol(item.symbol);
                  const currentPrice = parseFloat(currentPriceStr);
                  const entryPrice = parseFloat(item.entryPrice);
                  const pnl = currentPrice - entryPrice;
                  return { ...item, currentPrice: currentPriceStr, pnl };
              } catch (e) {
                  console.error(`Could not update price for ${item.symbol}`, e);
                  return item;
              }
          })
      );
      updatePortfolio(updatedPortfolio);
      setPortfolioLastUpdated(new Date());
      setIsPortfolioLoading(false);
  }, []);

  const getRecommendations = useCallback(async () => {
    setLoading(true);
    setError(null);
    setData(null);
    try {
      const result = await fetchStockRecommendations();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? `Failed to fetch recommendations. ${err.message}` : 'An unknown error occurred.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);
  
  // Effect to load data and set up market status polling
  useEffect(() => {
    // Load portfolio & history from localStorage on initial mount
    try {
      const savedPortfolio = localStorage.getItem('aiStockInsightPortfolio');
      const savedHistory = localStorage.getItem('aiStockInsightHistory');
      const initialPortfolio = savedPortfolio ? JSON.parse(savedPortfolio) : [];
      if (savedHistory) setClosedTrades(JSON.parse(savedHistory));
      
      setPortfolio(initialPortfolio);
      getRecommendations();
      
      const status = getMarketStatus();
      setMarketStatus(status);

      // Perform one initial update regardless of market status
      if (initialPortfolio.length > 0) {
        updatePortfolioPrices(initialPortfolio);
      }
    } catch (e) {
      console.error("Failed to parse data from localStorage", e);
      setPortfolio([]);
      setClosedTrades([]);
      getRecommendations();
    }
  }, [getRecommendations, updatePortfolioPrices]);

  // Effect to manage the live price polling based on market status and portfolio content
  useEffect(() => {
    const startPolling = () => {
      if (pollingRef.current) clearInterval(pollingRef.current); // Clear any existing interval
      pollingRef.current = window.setInterval(() => {
        // Check visibility to avoid background polling
        if (document.hidden) return;
        setPortfolio(currentPortfolio => {
            if(currentPortfolio.length > 0) {
                updatePortfolioPrices(currentPortfolio);
            }
            return currentPortfolio;
        });
      }, 8000); // Poll every 8 seconds
    };

    const stopPolling = () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
    };
    
    if (marketStatus === 'OPEN' && portfolio.length > 0) {
        startPolling();
    } else {
        stopPolling();
    }

    // Cleanup on component unmount
    return () => stopPolling();
  }, [marketStatus, portfolio.length, updatePortfolioPrices]);
  
  const updatePortfolio = (newPortfolio: PortfolioItem[]) => {
      setPortfolio(newPortfolio);
      localStorage.setItem('aiStockInsightPortfolio', JSON.stringify(newPortfolio));
  };
  
  const updateClosedTrades = (newHistory: ClosedTrade[]) => {
      setClosedTrades(newHistory);
      localStorage.setItem('aiStockInsightHistory', JSON.stringify(newHistory));
  }

  const handleBuyTrade = (tradeDetails: Omit<PortfolioItem, 'id' | 'purchaseDate'>) => {
    if (getMarketStatus() === 'CLOSED') {
      setError("Cannot place trades while the market is closed. Please wait for the next trading session.");
      window.scrollTo(0, 0); // Scroll to top to show error
      return;
    }
    const newPortfolioItem: PortfolioItem = {
      ...tradeDetails,
      id: `${tradeDetails.symbol}-${Date.now()}`,
      purchaseDate: new Date().toISOString(),
    };
    updatePortfolio([...portfolio, newPortfolioItem]);
    setActiveTab('positions'); // Switch to positions tab after buying
  };
  
  const handleSellTrade = async (id: string): Promise<string | undefined> => {
    if (getMarketStatus() === 'CLOSED') {
      const errorMsg = "Cannot sell positions while the market is closed. Please wait for the next trading session.";
      setError(errorMsg);
      window.scrollTo(0, 0); // Scroll to top to show error
      return errorMsg;
    }

    const itemToSell = portfolio.find(item => item.id === id);
    if (!itemToSell) return "Item not found in portfolio.";

    try {
      const exitPriceStr = await fetchCurrentPriceForSymbol(itemToSell.symbol);
      const exitPrice = parseFloat(exitPriceStr);
      const entryPrice = parseFloat(itemToSell.entryPrice);

      const newClosedTrade: ClosedTrade = {
        id: itemToSell.id,
        symbol: itemToSell.symbol,
        companyName: itemToSell.companyName,
        entryPrice: itemToSell.entryPrice,
        exitPrice: exitPriceStr,
        pnl: exitPrice - entryPrice,
        purchaseDate: itemToSell.purchaseDate,
        sellDate: new Date().toISOString(),
      };
      
      updateClosedTrades([newClosedTrade, ...closedTrades]);
      
      const newPortfolio = portfolio.filter(item => item.id !== id);
      updatePortfolio(newPortfolio);
      setActiveTab('history'); // Switch to history tab after selling
    } catch (err) {
      const errorMsg = err instanceof Error ? `Failed to sell trade. ${err.message}` : 'An unknown error occurred during sell.';
      setError(errorMsg);
      return errorMsg;
    }
  };

  const handleInitiateTrade = (symbol: string) => {
    setTradeSymbol(symbol);
    setActiveTab('order');
    setSelectedStock(null); // Close modal after initiating trade
  }

  const handleSelectStock = (stock: StockRecommendation) => {
    setSelectedStock(stock);
  };

  const handleCloseModal = () => {
    setSelectedStock(null);
  };

  const intradayRecs = data?.recommendations.filter(r => r.type === 'Intraday') || [];
  const btstRecs = data?.recommendations.filter(r => r.type === 'BTST') || [];

  return (
    <div className="min-h-screen bg-gray-900 text-gray-200 font-sans">
      <Header />
      <main className="container mx-auto p-4 md:p-8">
        {selectedStock && (
            <StockDetailModal 
                stock={selectedStock} 
                onClose={handleCloseModal}
                onInitiateTrade={handleInitiateTrade}
                isInPortfolio={portfolio.some(p => p.symbol === selectedStock.symbol)}
            />
        )}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8">
          <div className="mb-4 md:mb-0">
            <h1 className="text-3xl md:text-4xl font-bold text-white">Daily Stock Insights</h1>
            <p className="text-gray-400 mt-1">AI-powered recommendations with live paper trading</p>
          </div>
          <button
            onClick={() => getRecommendations()}
            disabled={loading}
            className="flex items-center justify-center px-5 py-3 border border-transparent text-base font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 disabled:cursor-not-allowed transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-indigo-500"
          >
            <RefreshIcon className={`w-5 h-5 mr-2 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Analyzing Market...' : 'Refresh Recommendations'}
          </button>
        </div>

        {error && (
          <div className="bg-red-900/50 border border-red-700 text-red-200 px-4 py-3 rounded-lg relative mb-8" role="alert">
            <strong className="font-bold">Error: </strong>
            <span className="block sm:inline">{error}</span>
            <button onClick={() => setError(null)} className="absolute top-0 bottom-0 right-0 px-4 py-3" aria-label="Close">
              <span className="text-2xl">&times;</span>
            </button>
          </div>
        )}

        <TradingTerminal
          portfolio={portfolio}
          closedTrades={closedTrades}
          onBuy={handleBuyTrade}
          onSell={handleSellTrade}
          onRefreshPrices={() => updatePortfolioPrices(portfolio)}
          isPortfolioLoading={isPortfolioLoading}
          portfolioLastUpdated={portfolioLastUpdated}
          fetchStockDetails={fetchStockDetails}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          initialTradeSymbol={tradeSymbol}
          setInitialTradeSymbol={setTradeSymbol}
          marketStatus={marketStatus}
        />

        {data && !loading && (
          <div className="my-8 p-4 bg-gray-800 border border-gray-700 rounded-lg shadow-lg">
            <h2 className="text-lg font-semibold text-indigo-400 mb-2">Market Sentiment Analysis</h2>
            <p className="text-gray-300 italic mb-3">"{data.marketSentiment}"</p>
             {data.strategyAnalysis && (
                <>
                    <h3 className="text-md font-semibold text-indigo-300 mb-1">Strategy Note</h3>
                    <p className="text-gray-400 text-sm">{data.strategyAnalysis}</p>
                </>
             )}
          </div>
        )}
        
        {data?.sources && data.sources.length > 0 && !loading && (
          <div className="mb-8 p-4 bg-gray-800 border border-gray-700 rounded-lg">
            <h2 className="text-lg font-semibold text-green-400 mb-2">Live Data Sources</h2>
            <p className="text-sm text-gray-400 mb-3">These recommendations were generated using live information from the following web sources:</p>
            <ul className="space-y-2">
              {data.sources.map((source, index) => (
                <li key={index} className="text-gray-300 text-sm">
                  <a href={source.uri} target="_blank" rel="noopener noreferrer" className="flex items-center text-indigo-400 hover:text-indigo-300 group" title={source.uri}>
                    <span className="truncate group-hover:underline">{source.title}</span>
                    <ExternalLinkIcon className="w-4 h-4 ml-2 flex-shrink-0" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="space-y-10">
          <div>
            <h2 className="text-2xl font-semibold border-b-2 border-indigo-500 pb-2 mb-6 text-white">Intraday Picks</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {loading 
                ? Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)
                : intradayRecs.map((rec) => <RecommendationCard key={rec.symbol} recommendation={rec} onSelectStock={handleSelectStock} />)}
            </div>
             { !loading && intradayRecs.length === 0 && <p className="text-gray-500">No intraday recommendations available.</p> }
          </div>

          <div>
            <h2 className="text-2xl font-semibold border-b-2 border-purple-500 pb-2 mb-6 text-white">BTST (Buy Today, Sell Tomorrow)</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {loading
                ? Array.from({ length: 2 }).map((_, i) => <SkeletonCard key={i} />)
                : btstRecs.map((rec) => <RecommendationCard key={rec.symbol} recommendation={rec} onSelectStock={handleSelectStock} />)}
            </div>
            { !loading && btstRecs.length === 0 && <p className="text-gray-500">No BTST recommendations available.</p> }
          </div>
        </div>

        <Disclaimer />
      </main>
    </div>
  );
};

export default App;
