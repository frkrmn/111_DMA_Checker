
export interface CryptoItem {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
  market_cap_rank: number;
  dma111?: number;
  percentage_distance?: number;
}

export interface CoinGeckoHistory {
  prices: [number, number][];
}

export enum AnalysisStatus {
  IDLE = 'IDLE',
  FETCHING_LIST = 'FETCHING_LIST',
  ANALYZING = 'ANALYZING',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR'
}

export interface LogEntry {
  timestamp: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
}
