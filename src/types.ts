
export type AssetCategory = 'CRYPTO' | 'STOCKS' | 'INDICES' | 'FOREX';

export interface MarketBar {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

export interface AssetItem {
  id: string;
  symbol: string;
  category: AssetCategory;
  current_price: number;
  dma111?: number;
  percentage_distance?: number;
  name?: string;
  image?: string;
  market_cap_rank?: number;
}

export interface CryptoItem extends AssetItem { } // Backward compatibility if needed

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
