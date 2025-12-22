import React, { useState, useCallback, useMemo } from 'react';
import {
  Play,
  RotateCw,
  Settings2,
  Code2,
  ArrowUpNarrowWide,
  Zap,
  Globe,
  Fingerprint,
  TrendingUp,
  Brain
} from 'lucide-react';
import {
  CryptoItem,
  AnalysisStatus,
  LogEntry
} from './types';
import {
  fetchHistory,
  analyzeDMA,
  delay,
  fetchTop100Symbols
} from './services/cryptocompare';
import { getExpertInsight } from './services/gemini';
import LogViewer from './components/LogViewer';

const INITIAL_SYMBOLS = "BTC, ETH, SOL, XRP, BNB, DOGE, ADA, AVAX, DOT, SHIB, LINK, TRX, MATIC, LTC, BCH, UNI, NEAR, ICP, APT, FIL, STX, ARB, RNDR, OP, LDO, ATOM, XLM, CRO, VET, PEPE, SUI, SEI, BEAM, AAVE, PYTH, STRK, ALGO, JUP, WIF, FLOKI, TIA, PENDLE, ONDO, BONK, MKR, ENA, HBAR, FTM, FET, GRT";

const App: React.FC = () => {
  const [status, setStatus] = useState<AnalysisStatus>(AnalysisStatus.IDLE);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [coins, setCoins] = useState<CryptoItem[]>([]);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [symbolList, setSymbolList] = useState(INITIAL_SYMBOLS);
  const [aiInsight, setAiInsight] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  const addLog = useCallback((message: string, type: LogEntry['type'] = 'info') => {
    const entry: LogEntry = {
      timestamp: new Date().toLocaleTimeString(),
      message,
      type
    };
    setLogs(prev => [...prev.slice(-99), entry]); // keep last 100 logs
  }, []);

  const syncTop100 = async () => {
    setIsSyncing(true);
    addLog("[NETWORK] Fetching current Top 100 Market Cap manifest...", "info");
    try {
      const topSymbols = await fetchTop100Symbols();
      setSymbolList(topSymbols.join(", "));
      addLog(`[SUCCESS] Payload updated with current Top ${topSymbols.length} assets.`, "success");
    } catch (err: any) {
      addLog(`[ERROR] Sync failed: ${err.message}`, "error");
    } finally {
      setIsSyncing(false);
    }
  };

  const runAnalysis = async () => {
    if (status === AnalysisStatus.ANALYZING) return;

    try {
      setAiInsight(null);
      setCoins([]);
      setLogs([]);
      setStatus(AnalysisStatus.ANALYZING);

      const targets = symbolList.split(/[\s,]+/).map(s => s.trim().toUpperCase()).filter(s => s.length > 0);
      setProgress({ current: 0, total: targets.length });

      addLog(`[SYSTEM] Initializing CryptoCompare Retro-Engine...`, 'info');
      addLog(`[CONFIG] Targeting ${targets.length} assets for DMA-111 analysis.`, 'warning');

      const batchSize = 2; // Reduced to 2 to respect free tier limits
      const finalAnalyzed: CryptoItem[] = [];

      for (let i = 0; i < targets.length; i += batchSize) {
        const batch = targets.slice(i, i + batchSize);
        addLog(`>> Processing Batch ${Math.ceil((i + 1) / batchSize)}/${Math.ceil(targets.length / batchSize)}...`, 'info');

        const promises = batch.map(async (symbol) => {
          try {
            const bars = await fetchHistory(symbol);
            const { yesterdayPrice, dma111 } = analyzeDMA(bars);

            const dist = dma111 > 0 ? ((yesterdayPrice - dma111) / dma111) * 100 : 0;
            const analyzed: CryptoItem = {
              id: symbol,
              symbol: symbol,
              name: symbol,
              image: ``,
              current_price: yesterdayPrice,
              market_cap_rank: 0,
              dma111,
              percentage_distance: dist
            };

            const trend = dist > 0 ? 'BULL' : 'BEAR';
            addLog(`${symbol}: $${yesterdayPrice < 1 ? yesterdayPrice.toFixed(4) : yesterdayPrice.toLocaleString()} [${trend} ${Math.abs(dist).toFixed(2)}%]`, dist > 0 ? 'success' : 'info');

            return analyzed;
          } catch (err: any) {
            // Check for rate limit specific error
            if (err.message && err.message.toLowerCase().includes('rate limit')) {
              addLog(`[RATE_LIMIT] Checking ${symbol} failed. Slowing down...`, 'warning');
              await delay(2000); // Extra cooldown penalty
            } else {
              addLog(`[ERROR] ${symbol}: ${err.message}`, 'error');
            }
            return null;
          }
        });

        const results = await Promise.all(promises);
        const successful = results.filter((c): c is CryptoItem => c !== null);

        finalAnalyzed.push(...successful);
        setCoins(prev => [...prev, ...successful]);
        setProgress(prev => ({ ...prev, current: Math.min(prev.current + batchSize, targets.length) }));

        if (i + batchSize < targets.length) {
          await delay(1500); // Increased delay between batches
        }
      }

      setStatus(AnalysisStatus.COMPLETED);
      addLog(`Analysis complete. Processed ${finalAnalyzed.length} assets.`, 'success');

      // AI Insight
      const bullish = finalAnalyzed.filter(c => (c.percentage_distance || 0) > 0);
      if (bullish.length > 0) {
        addLog(`[AI] Requesting institutional insight for ${bullish.length} bullish assets...`, 'warning');
        const insight = await getExpertInsight(bullish);
        setAiInsight(insight);
        addLog(`[AI] Intelligence packet received.`, 'success');
      } else {
        setAiInsight("No bullish setups found relative to 111-DMA. Market is seemingly bearish.");
      }

    } catch (error: any) {
      addLog(`FATAL_ERROR: ${error.message}`, 'error');
      setStatus(AnalysisStatus.ERROR);
    }
  };

  const sortedResults = useMemo(() => {
    return [...coins].sort((a, b) => {
      // Sort Bullish to Bearish (Descending order of percentage)
      const distA = a.percentage_distance || 0;
      const distB = b.percentage_distance || 0;
      return distB - distA;
    });
  }, [coins]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 selection:bg-emerald-500/30 font-sans pb-20">

      {/* Navigation */}
      <nav className="border-b border-white/5 bg-slate-950/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-2.5 bg-emerald-500/10 rounded-xl border border-emerald-500/20 shadow-[0_0_15px_rgba(16,185,129,0.2)]">
              <Zap className="text-emerald-500 w-6 h-6" />
            </div>
            <div>
              <h1 className="font-black text-xl tracking-tight text-white uppercase italic flex items-center gap-1">
                Quant<span className="text-emerald-500">Retro</span>.CC
              </h1>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-[0.25em]">Institutional Engine</p>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <button
              onClick={runAnalysis}
              disabled={status === AnalysisStatus.ANALYZING}
              className={`group flex items-center gap-3 px-8 py-3 rounded-xl font-bold text-sm tracking-wide transition-all shadow-lg active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed ${status !== AnalysisStatus.ANALYZING
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-500/20'
                : 'bg-slate-800 text-slate-500 border border-white/5'
                }`}
            >
              {status === AnalysisStatus.ANALYZING ? (
                <RotateCw className="w-4 h-4 animate-spin" />
              ) : (
                <Play className="w-4 h-4 fill-current group-hover:translate-x-0.5 transition-transform" />
              )}
              {status === AnalysisStatus.IDLE ? 'EXECUTE ANALYSIS' : 'RE-RUN SEQUENCE'}
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 mt-12 grid grid-cols-1 lg:grid-cols-12 gap-10">

        {/* Left Column: Input & Results */}
        <div className="lg:col-span-8 space-y-8">

          {/* Input Module */}
          <div className="bg-slate-900/40 border border-white/5 rounded-3xl p-1 shadow-2xl backdrop-blur-sm group focus-within:ring-2 ring-emerald-500/20 transition-all">
            <div className="bg-slate-950/50 rounded-[1.3rem] p-7 border border-white/5">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-slate-800/50 rounded-lg border border-white/5">
                    <Settings2 className="w-4 h-4 text-emerald-500" />
                  </div>
                  <div>
                    <h3 className="text-xs font-black uppercase tracking-[0.2em] text-slate-300">Target Manifest</h3>
                    <p className="text-[10px] text-slate-600 font-bold uppercase tracking-widest mt-0.5">Input Tickers</p>
                  </div>
                </div>
                <button
                  onClick={syncTop100}
                  disabled={isSyncing || status === AnalysisStatus.ANALYZING}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-500/5 border border-emerald-500/10 text-[10px] font-black text-emerald-500 hover:bg-emerald-500/10 transition-all disabled:opacity-50"
                >
                  <Globe className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
                  {isSyncing ? 'SYNCING...' : 'SYNC TOP 100'}
                </button>
              </div>
              <div className="relative">
                <div className="absolute top-4 left-4 pointer-events-none">
                  <Code2 className="w-4 h-4 text-emerald-500/30" />
                </div>
                <textarea
                  value={symbolList}
                  onChange={(e) => setSymbolList(e.target.value)}
                  placeholder="BTC, ETH, XRP..."
                  spellCheck={false}
                  className="w-full h-32 bg-slate-900/30 border border-white/5 rounded-2xl p-4 pl-12 text-xs font-mono text-slate-300 focus:outline-none focus:bg-slate-900/50 transition-colors resize-none placeholder:text-slate-800 leading-loose scrollbar-thin"
                />
                <div className="absolute bottom-3 right-4 text-[9px] text-emerald-500/60 font-bold uppercase tracking-widest flex items-center gap-1.5">
                  <div className="w-1 h-1 bg-emerald-500 rounded-full animate-pulse"></div>
                  Ready
                </div>
              </div>
            </div>
          </div>

          {/* Results Table */}
          <div className="bg-slate-900/50 border border-white/5 rounded-[2.5rem] overflow-hidden shadow-2xl relative">
            <div className="px-10 py-6 border-b border-white/5 flex justify-between items-center bg-slate-950/30">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-emerald-500/10 rounded-xl flex items-center justify-center border border-emerald-500/10 shadow-[0_0_10px_rgba(16,185,129,0.1)]">
                  <ArrowUpNarrowWide className="w-5 h-5 text-emerald-500" />
                </div>
                <div>
                  <h3 className="font-black text-white text-xs uppercase tracking-[0.2em]">Analysis Matrix</h3>
                  <p className="text-[10px] text-slate-500 uppercase font-bold tracking-widest mt-0.5">Sorted by Momentum (Bullish → Bearish)</p>
                </div>
              </div>
              {status === AnalysisStatus.ANALYZING && (
                <div className="flex flex-col items-end gap-2">
                  <div className="text-[10px] font-black text-emerald-500 tracking-[0.2em] animate-pulse">
                    PROCESSING PACKETS: {progress.current}/{progress.total}
                  </div>
                  <div className="w-32 h-1 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 transition-all duration-300 shadow-[0_0_10px_rgba(16,185,129,0.8)]"
                      style={{ width: `${(progress.current / (progress.total || 1)) * 100}%` }}
                    ></div>
                  </div>
                </div>
              )}
            </div>

            <div className="overflow-x-auto min-h-[400px]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-950/40 text-slate-500 text-[9px] font-black uppercase tracking-[0.25em]">
                    <th className="px-8 py-5 border-b border-white/5">Asset</th>
                    <th className="px-8 py-5 border-b border-white/5">Details</th>
                    <th className="px-8 py-5 border-b border-white/5">111-DMA Baseline</th>
                    <th className="px-8 py-5 text-right border-b border-white/5">Proximity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.02]">
                  {sortedResults.length > 0 ? (
                    sortedResults.map((coin) => (
                      <tr key={coin.id} className="hover:bg-white/[0.02] transition-colors group">
                        <td className="px-8 py-6">
                          <div className="flex items-center gap-4">
                            <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center border border-white/5 text-[9px] font-black text-emerald-500 italic shadow-lg group-hover:scale-105 transition-transform">
                              {coin.symbol.substring(0, 3)}
                            </div>
                            <span className="text-sm font-black text-slate-200 tracking-tight">{coin.symbol}</span>
                          </div>
                        </td>
                        <td className="px-8 py-6">
                          <div className="flex flex-col">
                            <span className="text-xs font-mono font-bold text-slate-300">
                              ${coin.current_price < 0.01 ? coin.current_price.toFixed(6) : coin.current_price.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </span>
                            <span className="text-[10px] text-slate-600 font-bold uppercase tracking-wider">Yesterday Close</span>
                          </div>
                        </td>
                        <td className="px-8 py-6">
                          <span className="text-xs font-mono text-slate-500">
                            ${coin.dma111?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </span>
                        </td>
                        <td className="px-8 py-6 text-right">
                          <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-black tracking-wide border ${(coin.percentage_distance || 0) > 0
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                            : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                            }`}>
                            {(coin.percentage_distance || 0) > 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingUp className="w-3 h-3 rotate-180" />}
                            {(coin.percentage_distance || 0).toFixed(2)}%
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="px-10 py-40 text-center">
                        <div className="flex flex-col items-center gap-4 opacity-30">
                          <Fingerprint className="w-12 h-12 text-slate-500" />
                          <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">No Data Manifest</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column: AI & Logs */}
        <div className="lg:col-span-4 space-y-8">

          <div className="space-y-4">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-[9px] font-black text-slate-500 uppercase tracking-[0.3em] flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping"></span>
                Terminal Stream
              </h3>
            </div>
            <LogViewer logs={logs} />
          </div>

          <div className="bg-gradient-to-br from-slate-900 via-slate-950 to-emerald-950/20 border border-emerald-500/10 rounded-[2.5rem] p-8 shadow-2xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-[100px] pointer-events-none group-hover:bg-emerald-500/10 transition-colors duration-1000"></div>

            <div className="relative z-10 space-y-6">
              <div className="flex items-center gap-4 border-b border-white/5 pb-6">
                <div className="p-3 bg-emerald-500/10 rounded-xl border border-emerald-500/20 shadow-lg">
                  <Brain className="w-6 h-6 text-emerald-400" />
                </div>
                <div>
                  <h3 className="font-black text-white text-base uppercase italic tracking-tighter">Gemini<span className="text-emerald-500">Pro</span></h3>
                  <p className="text-[9px] text-emerald-500/60 uppercase font-black tracking-[0.3em]">Analysis Layer</p>
                </div>
              </div>

              <div className="min-h-[200px]">
                {aiInsight ? (
                  <div className="text-[11px] text-slate-300 leading-relaxed font-medium space-y-4">
                    {aiInsight.split('\n').map((para, i) => (
                      <p key={i} className="border-l-2 border-emerald-500/30 pl-4">{para}</p>
                    ))}
                  </div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center gap-4 py-10 opacity-50">
                    <div className="w-8 h-8 rounded-full border-2 border-slate-700 border-t-emerald-500 animate-spin"></div>
                    <p className="text-[9px] text-slate-500 uppercase tracking-[0.2em] font-black">Waiting for Data...</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto px-6 mt-20 pt-10 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-6 opacity-60 hover:opacity-100 transition-opacity">
        <p className="text-[10px] text-slate-600 uppercase tracking-[0.3em] font-black">
          © 2025 Antigravity Dev
        </p>
        <div className="flex gap-8 text-[10px] font-black uppercase tracking-widest text-slate-600">
          <span>min-api.cryptocompare</span>
          <span>Google_Gemini</span>
        </div>
      </footer>
    </div>
  );
};

export default App;
