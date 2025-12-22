
export interface CryptoCompareBar {
  time: number;
  close: number;
  open: number;
  high: number;
  low: number;
}

export const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Fetches the current top 100 cryptocurrencies by market cap.
 */
export async function fetchTop100Symbols(): Promise<string[]> {
  const url = `https://min-api.cryptocompare.com/data/top/mktcapfull?limit=100&tsym=USD`;
  const response = await fetch(url);
  if (!response.ok) throw new Error("Failed to fetch top coins");
  
  const json = await response.json();
  if (json.Response === "Error") throw new Error(json.Message);

  return json.Data.map((item: any) => item.CoinInfo.Name);
}

/**
 * Fetches historical daily data from CryptoCompare.
 * We fetch 115 days to ensure we have enough for a 111-day DMA ending yesterday.
 */
export async function fetchHistory(symbol: string): Promise<CryptoCompareBar[]> {
  const url = `https://min-api.cryptocompare.com/data/v2/histoday?fsym=${symbol.toUpperCase()}&tsym=USD&limit=115`;
  
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HTTP Error: ${response.status}`);
  }
  
  const json = await response.json();
  if (json.Response === 'Error') {
    throw new Error(json.Message || 'Symbol not found');
  }
  
  return json.Data.Data;
}

/**
 * Processes the historical bars to find yesterday's close and the preceding 111-DMA.
 */
export function analyzeDMA(bars: CryptoCompareBar[]): { yesterdayPrice: number; dma111: number } {
  if (bars.length < 112) {
    throw new Error('Insufficient historical data (need 112+ bars)');
  }

  // bars[last] is usually the current day's partial candle.
  // bars[last-1] is yesterday's completed candle.
  const yesterdayIndex = bars.length - 2;
  const yesterdayPrice = bars[yesterdayIndex].close;

  // 111-DMA ending at yesterday
  const dmaPeriod = bars.slice(yesterdayIndex - 110, yesterdayIndex + 1);
  const sum = dmaPeriod.reduce((acc, bar) => acc + bar.close, 0);
  const dma111 = sum / 111;

  return { yesterdayPrice, dma111 };
}
