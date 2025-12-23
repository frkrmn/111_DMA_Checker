
import { MarketBar } from '../types';

export const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Fetches the current top N cryptocurrencies by market cap.
 */
export interface CoinInfo {
  name: string;
  fullName: string;
  symbol: string;
  imageUrl?: string;
}

export async function fetchTopCoins(limit: number = 200): Promise<CoinInfo[]> {
  const MAX_PER_PAGE = 100;
  const pages = Math.ceil(limit / MAX_PER_PAGE);
  let allCoins: CoinInfo[] = [];

  for (let page = 0; page < pages; page++) {
    const currentLimit = Math.min(MAX_PER_PAGE, limit - (page * MAX_PER_PAGE));
    const url = `https://min-api.cryptocompare.com/data/top/mktcapfull?limit=${currentLimit}&page=${page}&tsym=USD`;

    const response = await fetch(url);
    if (!response.ok) throw new Error(`Failed to fetch page ${page}`);

    const json = await response.json();
    if (json.Response === "Error") throw new Error(json.Message);

    const coins = json.Data.map((item: any) => ({
      name: item.CoinInfo.Name,
      fullName: item.CoinInfo.FullName,
      symbol: item.CoinInfo.Name,
      imageUrl: item.CoinInfo.ImageUrl ? `https://www.cryptocompare.com${item.CoinInfo.ImageUrl}` : undefined
    }));

    allCoins = [...allCoins, ...coins];
  }

  return allCoins;
}

// Keep backward compatibility for a moment if needed, or just let the caller update
export async function fetchTop100Symbols(): Promise<string[]> {
  const coins = await fetchTopCoins(100);
  return coins.map(c => c.symbol);
}

/**
 * Fetches historical daily data from CryptoCompare.
 * We fetch 115 days to ensure we have enough for a 111-day DMA ending yesterday.
 */
export async function fetchHistory(symbol: string): Promise<MarketBar[]> {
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
export function analyzeDMA(bars: MarketBar[], offset: number = 1): { yesterdayPrice: number; dma111: number } {
  if (bars.length < 112) {
    throw new Error(`Insufficient historical data (need 112+, got ${bars.length})`);
  }

  // offset=1 means bars[last] is Today (ignore), so Yesterday is bars[last-1] -> params index = length-2
  // offset=0 means bars[last] is Yesterday (use it) -> params index = length-1
  const yesterdayIndex = bars.length - 1 - offset;

  if (yesterdayIndex < 110) {
    throw new Error(`Insufficient data before yesterday (Index ${yesterdayIndex})`);
  }

  const yesterdayPrice = bars[yesterdayIndex].close;

  // 111-DMA ending at yesterday
  // slice(start, end) where end is exclusive. 
  // We want [yesterdayIndex - 110, ... , yesterdayIndex] (total 111 items)
  // so slice(yesterdayIndex - 110, yesterdayIndex + 1)
  const dmaPeriod = bars.slice(yesterdayIndex - 110, yesterdayIndex + 1);

  if (dmaPeriod.length !== 111) {
    // This might happen if yesterdayIndex < 110, typically.
    throw new Error(`DMA Period calculation error (Got ${dmaPeriod.length} bars)`);
  }

  const sum = dmaPeriod.reduce((acc, bar) => acc + bar.close, 0);
  const dma111 = sum / 111;

  return { yesterdayPrice, dma111 };
}
