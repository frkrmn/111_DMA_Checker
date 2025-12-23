
import { MarketBar, AssetCategory } from '../types';

const BASE_URL = 'https://api.polygon.io';

function getDateString(date: Date): string {
    return date.toISOString().split('T')[0];
}

export interface PolygonTicker {
    ticker: string;
    name: string;
    market: string;
    locale: string;
    currency_name: string;
    active: boolean;
    primary_exchange?: string;
    last_updated_utc?: string;
}

export async function fetchPolygonAssets(category: AssetCategory, apiKey: string): Promise<PolygonTicker[]> {
    let market = 'stocks';
    if (category === 'FOREX') market = 'fx';
    if (category === 'INDICES') market = 'indices';
    // Crypto logic handled by CryptoCompare, but Polygon also supports 'crypto'

    // Using v3 reference tickers
    // Note: Free tier might have limits on sorting by market cap.
    // We will just fetch "active" tickers.
    // For sorting, we might need to rely on default order or try 'composite_figi'?? 
    // Usually 'ticker' sort is default.
    const limit = 100;
    const url = `${BASE_URL}/v3/reference/tickers?market=${market}&active=true&limit=${limit}&sort=ticker&order=asc&apiKey=${apiKey}`;

    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`Polygon Assets Error: ${response.status}`);
    }

    const json = await response.json();
    if (json.status !== 'OK') throw new Error("Failed to fetch asset list");

    return json.results as PolygonTicker[];
}

export async function fetchHistoryMassive(ticker: string, apiKey: string): Promise<MarketBar[]> {
    // Massive/Polygon logic
    // We need 111 DMA + Yesterday = 112 points minimum.
    // We ask for ~150 days to be safe.

    const end = new Date();
    end.setDate(end.getDate() - 1); // Yesterday (Completed day)

    const start = new Date();
    start.setDate(end.getDate() - 200); // 200 days back to cover weekends/holidays for TradFi (5 trading days/week)

    const from = getDateString(start);
    const to = getDateString(end);

    const url = `${BASE_URL}/v2/aggs/ticker/${ticker}/range/1/day/${from}/${to}?adjusted=true&sort=asc&limit=500&apiKey=${apiKey}`;

    const response = await fetch(url);

    if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
            throw new Error("Auth Error: Check VITE_MASSIVE_API_KEY");
        }
        if (response.status === 429) {
            throw new Error("Rate Limit (Polygon)");
        }
        throw new Error(`Polygon API: ${response.status}`);
    }

    const json = await response.json();
    if (json.status !== 'OK' && json.status !== 'DELAYED') {
        // Sometimes it returns DELAYED status which is fine for historical
        if (json.count === 0 || !json.results) throw new Error("No data found");
        // If error property exists
        if (json.error) throw new Error(json.error);
    }

    if (!json.results || json.results.length === 0) {
        throw new Error("No data found");
    }

    return json.results.map((bar: any) => ({
        time: bar.t / 1000,
        open: bar.o,
        high: bar.h,
        low: bar.l,
        close: bar.c,
        volume: bar.v
    }));
}
