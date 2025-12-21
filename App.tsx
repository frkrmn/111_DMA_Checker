
import React, { useState, useCallback, useMemo } from 'react';
import { Play, TrendingUp, ShieldAlert, BarChart3, BrainCircuit, RefreshCw, Github, ListFilter, Settings2, Code2, History as HistoryIcon, ArrowUpNarrowWide, Zap, Globe } from 'lucide-react';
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
    setLogs(prev => [...prev, entry]);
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
      
      const batchSize = 10;
      const finalAnalyzed: CryptoItem[] = [];

      for (let i = 0; i < targets.length; i += batchSize) {
        const batch = targets.slice(i, i + batchSize);
        addLog(`>> Processing Batch ${Math.floor(i/batchSize) + 1}...`, 'info');

        for (const symbol of batch) {
          try {
            // Respect public rate limits
            await delay(1200); 
            
            const bars = await fetchHistory(symbol);
            const { yesterdayPrice, dma111 } = analyzeDMA(bars);
            
            const analyzed: CryptoItem = {
              id: symbol,
              symbol: symbol,
              name: symbol,
              image: ``, // Placeholder
              current_price: yesterdayPrice,
              market_cap_rank: 0,
              dma111,
              percentage_distance: dma111 > 0 ? ((yesterdayPrice - dma111) / dma111) * 100 : 0
            };

            finalAnalyzed.push(analyzed);
            setCoins(prev => [...prev, analyzed]);
            setProgress(prev => ({ ...prev, current: prev.current + 1 }));

            const dist = analyzed.percentage_distance!;
            const trend = dist > 0 ? 'BULLISH' : 'BEARISH';
            addLog(`${symbol}: Close $${yesterdayPrice.toLocaleString()} | ${trend} (${dist.toFixed(2)}%)`, dist > 0 ? 'success' : 'info');

          } catch (err: any) {
            addLog(`Error [${symbol}]: ${err.message}`, 'error');
            setProgress(prev => ({ ...prev, current: prev.current + 1 }));
          }
        }

        if (i + batchSize < targets.length) {
          addLog(`Rate-limit cooldown active...`, 'warning');
          await delay(2000);
        }
      }

      setStatus(AnalysisStatus.COMPLETED);
      addLog('Analysis complete. Symbols sorted by DMA proximity.', 'success');

      const bullish = finalAnalyzed.filter(c => (c.percentage_distance || 0) > 0);
      if (bullish.length > 0) {
        const insight = await getExpertInsight(bullish);
        setAiInsight(insight);
      }

    } catch (error: any) {
      addLog(`FATAL_ERROR: ${error.message}`, 'error');
      setStatus(AnalysisStatus.ERROR);
    }
  };

  const sortedResults = useMemo(() => {
    return [...coins].sort((a, b) => {
      const distA = Math.abs(a.percentage_distance || 0);
      const distB = Math.abs(b.percentage_distance || 0);
      return distA - distB; 
    });
  }, [coins]);

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 selection:bg-emerald-500/30">
      <nav className="border-b border-white/5 bg-slate-950/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-2.5 bg-emerald-500/10 rounded-xl border border-emerald-500/20 shadow-lg">
              <Zap className="text-emerald-500 w-6 h-6" />
            </div>
            <div>
              <h1 className="font-black text-xl tracking-tight text-white uppercase italic">
                Quant<span className="text-emerald-500">Retro</span>.CC
              </h1>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-[0.2em]">CryptoCompare Institutional Engine</p>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <button 
              onClick={runAnalysis}
              disabled={status === AnalysisStatus.ANALYZING}
              className={`group flex items-center gap-3 px-10 py-3.5 rounded-2xl font-black transition-all shadow-2xl active:scale-95 disabled:opacity-50 ${
                status !== AnalysisStatus.ANALYZING
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-900/40' 
                  : 'bg-slate-800 text-slate-500'
              }`}
            >
              {status === AnalysisStatus.ANALYZING ? (
                <RefreshCw className="w-5 h-5 animate-spin" />
              ) : (
                <Play className="w-5 h-5 group-hover:translate-x-0.5 transition-transform" />
              )}
              {status === AnalysisStatus.IDLE ? 'LOAD YESTERDAY' : 'RE-RUN SCRIPT'}
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 mt-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 space-y-10">
          
          <div className="bg-slate-900/40 border border-white/5 rounded-[2.5rem] p-8 shadow-2xl backdrop-blur-sm">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-slate-800 rounded-lg">
                  <Settings2 className="w-4 h-4 text-emerald-500" />
                </div>
                <h3 className="text-xs font-black uppercase tracking-[0.3em] text-slate-400">Analysis Payload</h3>
              </div>
              <button 
                onClick={syncTop100}
                disabled={isSyncing || status === AnalysisStatus.ANALYZING}
                className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-black text-emerald-500 hover:bg-emerald-500/20 transition-all disabled:opacity-50"
              >
                <Globe className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
                {isSyncing ? 'SYNCING...' : 'SYNC TOP 100'}
              </button>
            </div>
            <div className="relative group">
              <div className="absolute top-5 left-5">
                <Code2 className="w-4 h-4 text-emerald-500/40" />
              </div>
              <textarea 
                value={symbolList}
                onChange={(e) => setSymbolList(e.target.value)}
                placeholder="BTC, ETH, XRP, SOL..."
                className="w-full h-32 bg-slate-950/80 border border-white/5 rounded-3xl p-7 pl-14 text-sm font-mono focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500/50 outline-none transition-all resize-none shadow-inner placeholder:text-slate-800 leading-relaxed"
              />
              <div className="absolute bottom-5 right-7 text-[10px] text-slate-700 font-bold uppercase tracking-widest flex items-center gap-2">
                <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></div>
                Target Payload
              </div>
            </div>
          </div>

          <div className="bg-slate-900/50 border border-white/5 rounded-[2.5rem] overflow-hidden shadow-2xl">
            <div className="px-10 py-8 border-b border-white/5 flex justify-between items-center bg-slate-950/30">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center border border-emerald-500/10">
                  <ArrowUpNarrowWide className="w-6 h-6 text-emerald-500" />
                </div>
                <div>
                  <h3 className="font-black text-white text-sm uppercase tracking-widest">Yesterday's Analysis</h3>
                  <p className="text-[10px] text-slate-500 uppercase font-bold tracking-widest mt-0.5">Sort: Proximity to 111-DMA (Close-to-Far)</p>
                </div>
              </div>
              {status === AnalysisStatus.ANALYZING && (
                <div className="flex flex-col items-end gap-2">
                  <div className="text-[10px] font-black text-emerald-500 tracking-[0.2em] animate-pulse">
                    PROGRESS: {progress.current}/{progress.total}
                  </div>
                  <div className="w-48 h-1.5 bg-slate-800 rounded-full overflow-hidden border border-white/5">
                    <div 
                      className="h-full bg-emerald-500 transition-all duration-1000 shadow-[0_0_15px_rgba(16,185,129,0.5)]" 
                      style={{ width: `${(progress.current / (progress.total || 1)) * 100}%` }}
                    ></div>
                  </div>
                </div>
              )}
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-950/60 text-slate-500 text-[10px] font-black uppercase tracking-[0.2em]">
                    <th className="px-10 py-6 border-b border-white/5">Asset Pair</th>
                    <th className="px-10 py-6 border-b border-white/5">Yesterday Close</th>
                    <th className="px-10 py-6 border-b border-white/5">111-DMA Baseline</th>
                    <th className="px-10 py-6 text-right border-b border-white/5">Distance %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.03] text-sm font-medium">
                  {sortedResults.length > 0 ? (
                    sortedResults.map((coin) => (
                      <tr key={coin.id} className="hover:bg-emerald-500/[0.03] transition-colors group">
                        <td className="px-10 py-7">
                          <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-2xl bg-slate-800 flex items-center justify-center border border-white/5 font-black text-emerald-500 text-[10px] italic shadow-lg group-hover:scale-110 transition-all">
                              {coin.symbol.substring(0, 3)}
                            </div>
                            <div>
                              <div className="font-black text-white text-base group-hover:text-emerald-400 transition-colors uppercase italic tracking-tight">{coin.symbol}</div>
                              <div className="text-[10px] text-slate-500 uppercase font-mono tracking-widest">{coin.symbol}/USD</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-10 py-7 font-mono font-bold text-slate-300 text-sm">
                          ${coin.current_price < 0.01 ? coin.current_price.toFixed(8) : coin.current_price.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-10 py-7 font-mono text-slate-500 text-sm">
                          ${coin.dma111?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-10 py-7 text-right">
                          <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black italic shadow-inner border ${
                            (coin.percentage_distance || 0) > 0 
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                              : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                          }`}>
                            {(coin.percentage_distance || 0) > 0 ? '▲' : '▼'}
                            {(coin.percentage_distance || 0).toFixed(2)}%
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="px-10 py-40 text-center">
                        <div className="flex flex-col items-center gap-6 opacity-40">
                          <div className="w-24 h-24 bg-slate-950 rounded-[2.5rem] border border-white/5 flex items-center justify-center shadow-2xl">
                            <HistoryIcon className="w-10 h-10 text-slate-800" />
                          </div>
                          <div className="space-y-2">
                            <p className="text-sm font-black text-slate-500 uppercase tracking-[0.3em]">System Standby</p>
                            <p className="text-xs text-slate-700 font-bold uppercase tracking-widest">Execute script or sync top 100 to load historicals</p>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-10">
          <div className="space-y-4">
            <h3 className="text-[10px] font-black text-slate-600 uppercase tracking-[0.4em] flex items-center gap-3 px-2">
              <div className="w-1 h-4 bg-emerald-500 rounded-full"></div>
              Engine Runtime Stream
            </h3>
            <LogViewer logs={logs} />
          </div>

          <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950 border border-emerald-500/10 rounded-[3rem] p-10 shadow-2xl relative overflow-hidden group">
            <div className="absolute -top-10 -left-10 w-40 h-40 bg-emerald-500/5 blur-[80px] group-hover:bg-emerald-500/10 transition-all duration-1000"></div>
            
            <div className="relative z-10 space-y-8">
              <div className="flex items-center gap-5">
                <div className="p-4 bg-black/40 rounded-2xl border border-white/5 shadow-xl">
                  <BrainCircuit className="w-8 h-8 text-emerald-400" />
                </div>
                <div>
                  <h3 className="font-black text-white text-lg uppercase italic tracking-tighter">AI Strat-Analyst</h3>
                  <p className="text-[10px] text-emerald-500/60 uppercase font-black tracking-[0.3em]">Institutional Layer</p>
                </div>
              </div>
              
              {aiInsight ? (
                <div className="text-[11px] text-slate-300 leading-relaxed font-bold space-y-6">
                  {aiInsight.split('\n').map((para, i) => (
                    <p key={i} className="border-l-4 border-emerald-500/30 pl-6 italic">{para}</p>
                  ))}
                </div>
              ) : (
                <div className="py-20 text-center space-y-6 bg-black/50 rounded-[2.5rem] border border-dashed border-white/5 shadow-inner">
                  <div className="relative mx-auto w-12 h-12">
                    <div className="absolute inset-0 border-4 border-slate-800 rounded-full"></div>
                    <div className="absolute inset-0 border-4 border-t-emerald-500 rounded-full animate-spin"></div>
                  </div>
                  <p className="text-[10px] text-slate-600 uppercase tracking-[0.2em] font-black px-10 leading-loose">
                    Awaiting retrospective packets for inference
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="p-8 bg-slate-950/80 border border-white/5 rounded-[2.5rem] shadow-2xl backdrop-blur-md">
             <div className="flex items-center gap-4 text-slate-500 text-[10px] uppercase font-black tracking-[0.2em] mb-8">
                <Github className="w-5 h-5 opacity-40" />
                <span>DYNAMIC_QUANT.PY</span>
             </div>
             <div className="space-y-6 text-[10px] text-slate-600 font-mono leading-loose">
                <div>
                  <p className="text-emerald-500/80 font-bold underline"># TOP_100_LOOKUP</p>
                  <p className="text-slate-400">top_coins = api.top_mktcap(limit=100)</p>
                </div>
                <div>
                  <p className="text-emerald-500/80 font-bold underline"># DMA_PROXIMITY_SORT</p>
                  <p className="text-slate-400">yield sorted(targets, key=abs_distance)</p>
                </div>
             </div>
          </div>
        </div>
      </main>

      <footer className="max-w-7xl mx-auto px-6 mt-32 pt-16 pb-20 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-10">
        <div className="text-[10px] text-slate-600 uppercase tracking-[0.3em] font-black italic">
          QuantRetro — Dynamic Market Sourcing Engine
        </div>
        <div className="flex gap-12 text-[10px] font-black uppercase tracking-widest text-slate-500">
           <span>min-api.cryptocompare.com</span>
           <span className="text-emerald-500/40">●</span>
           <span>Gemini.3.Pro</span>
        </div>
      </footer>
    </div>
  );
};

export default App;
