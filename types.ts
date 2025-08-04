
export interface StockRecommendation {
  symbol: string;
  companyName: string;
  type: 'Intraday' | 'BTST';
  rationale: string;
  entryPrice: string;
  targetPrice: string;
  stopLoss: string;
  priceAsOf: string;
}

export interface PortfolioItem extends StockRecommendation {
  id: string;
  purchaseDate: string;
  // Fields for live tracking
  currentPrice?: string;
  pnl?: number;
}

export interface ClosedTrade {
  id: string;
  symbol: string;
  companyName: string;
  entryPrice: string;
  exitPrice: string;
  pnl: number;
  purchaseDate: string;
  sellDate: string;
}

export interface GroundingSource {
    title: string;
    uri: string;
}

export interface ApiResponse {
    marketSentiment: string;
    strategyAnalysis?: string;
    recommendations: StockRecommendation[];
    sources?: GroundingSource[];
}