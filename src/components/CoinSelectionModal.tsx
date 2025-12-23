import React, { useState, useEffect, useMemo } from 'react';
import { X, Search, Check, Loader2, Plus, AlertCircle } from 'lucide-react';
import { fetchTopCoins } from '../services/cryptocompare';
import { fetchPolygonAssets } from '../services/massive';
import { AssetCategory } from '../types';

interface AssetItem {
    symbol: string;
    name: string;
    imageUrl?: string;
    description?: string;
}

interface CoinSelectionModalProps {
    isOpen: boolean;
    onClose: () => void;
    onAddCoins: (newCoins: string[]) => void;
    category: AssetCategory;
}

const CoinSelectionModal: React.FC<CoinSelectionModalProps> = ({
    isOpen,
    onClose,
    onAddCoins,
    category
}) => {
    const [items, setItems] = useState<AssetItem[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [search, setSearch] = useState('');
    const [selected, setSelected] = useState<Set<string>>(new Set());

    useEffect(() => {
        if (isOpen) {
            loadAssets();
            setSelected(new Set());
            setSearch('');
        }
    }, [isOpen, category]);

    const loadAssets = async () => {
        setIsLoading(true);
        setError(null);
        setItems([]);
        try {
            if (category === 'CRYPTO') {
                const data = await fetchTopCoins(200);
                setItems(data.map(d => ({
                    symbol: d.symbol,
                    name: d.fullName,
                    imageUrl: d.imageUrl,
                    description: 'Crypto'
                })));
            } else {
                // Polygon Assets
                const apiKey = import.meta.env.VITE_MASSIVE_API_KEY;
                if (!apiKey) throw new Error("Missing Polygon API Key");

                const data = await fetchPolygonAssets(category, apiKey);
                setItems(data.map(d => ({
                    symbol: d.ticker,
                    name: d.name,
                    // No image for polygon generic list easily without extra calls
                    description: d.currency_name || d.market
                })));
            }
        } catch (err: any) {
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    const filteredItems = useMemo(() => {
        if (!search) return items;
        const lower = search.toLowerCase();
        return items.filter(c =>
            c.symbol.toLowerCase().includes(lower) ||
            c.name.toLowerCase().includes(lower)
        );
    }, [items, search]);

    const toggleItem = (symbol: string) => {
        const next = new Set(selected);
        if (next.has(symbol)) {
            next.delete(symbol);
        } else {
            next.add(symbol);
        }
        setSelected(next);
    };

    const handleAdd = () => {
        onAddCoins(Array.from(selected));
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className="bg-slate-900 border border-white/10 w-full max-w-2xl rounded-3xl shadow-2xl flex flex-col max-h-[80vh] overflow-hidden animate-in zoom-in-95 duration-200">

                {/* Header */}
                <div className="p-6 border-b border-white/5 flex items-center justify-between bg-slate-950/50">
                    <div>
                        <h2 className="text-lg font-black text-white uppercase italic tracking-tight">Select <span className="text-emerald-500">{category}</span></h2>
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">
                            {category === 'CRYPTO' ? 'Top Market Cap' : 'Active Tickers'}
                        </p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-full text-slate-400 hover:text-white transition-colors">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Search & Toolbar */}
                <div className="p-4 border-b border-white/5 bg-slate-950/30 flex gap-4">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                        <input
                            type="text"
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            placeholder={`Search ${category}...`}
                            className="w-full bg-slate-900 border border-white/5 rounded-xl pl-10 pr-4 py-2.5 text-xs font-bold text-white placeholder:text-slate-600 focus:outline-none focus:border-emerald-500/50 transition-colors"
                        />
                    </div>
                    <div className="flex items-center gap-2 text-[10px] font-black uppercase text-slate-500">
                        <span>Selected:</span>
                        <span className="text-emerald-500 text-sm">{selected.size}</span>
                    </div>
                </div>

                {/* List */}
                <div className="flex-1 overflow-y-auto p-2 space-y-1 custom-scrollbar">
                    {isLoading ? (
                        <div className="h-40 flex flex-col items-center justify-center gap-3 text-slate-600">
                            <Loader2 className="w-6 h-6 animate-spin text-emerald-500" />
                            <span className="text-[10px] font-black uppercase tracking-widest">Fetching Market Data...</span>
                        </div>
                    ) : error ? (
                        <div className="h-40 flex flex-col items-center justify-center gap-2 text-rose-500">
                            <AlertCircle className="w-6 h-6" />
                            <span className="text-xs font-bold">{error}</span>
                        </div>
                    ) : (
                        filteredItems.length > 0 ? (
                            filteredItems.map((item, idx) => {
                                const isSelected = selected.has(item.symbol);
                                return (
                                    <div
                                        key={item.symbol}
                                        onClick={() => toggleItem(item.symbol)}
                                        className={`flex items-center gap-4 p-3 rounded-xl cursor-pointer border transition-all ${isSelected
                                            ? 'bg-emerald-500/10 border-emerald-500/30 shadow-[inset_0_0_10px_rgba(16,185,129,0.1)]'
                                            : 'bg-transparent border-transparent hover:bg-white/5 hover:border-white/5'
                                            }`}
                                    >
                                        <div className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${isSelected ? 'bg-emerald-500 border-emerald-500' : 'border-slate-700 bg-slate-800'
                                            }`}>
                                            {isSelected && <Check className="w-3.5 h-3.5 text-black stroke-[3]" />}
                                        </div>

                                        {item.imageUrl ? (
                                            <img src={item.imageUrl} alt={item.symbol} className="w-8 h-8 rounded-full" loading="lazy" />
                                        ) : (
                                            <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-[9px] font-black text-slate-500 border border-white/5">
                                                {item.symbol.substring(0, 2)}
                                            </div>
                                        )}

                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-baseline gap-2">
                                                <span className="text-sm font-black text-white">{item.symbol}</span>
                                                <span className="text-[10px] text-slate-500 font-bold hidden sm:inline-block truncate">{item.name}</span>
                                            </div>
                                        </div>

                                        <div className="text-[10px] text-slate-600 font-mono font-bold">
                                            {category === 'CRYPTO' ? `#${idx + 1}` : item.description}
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <div className="h-40 flex items-center justify-center text-slate-600 text-xs font-bold uppercase tracking-widest">
                                No assets found
                            </div>
                        )
                    )}
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-white/5 bg-slate-950/50 flex justify-end gap-3">
                    <button
                        onClick={onClose}
                        className="px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider text-slate-500 hover:text-white hover:bg-white/5 transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleAdd}
                        disabled={selected.size === 0}
                        className="bg-emerald-500 hover:bg-emerald-400 text-white px-8 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider shadow-lg shadow-emerald-500/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-95 flex items-center gap-2"
                    >
                        <Plus className="w-4 h-4" />
                        Add Assets
                    </button>
                </div>

            </div>
        </div>
    );
};

export default CoinSelectionModal;
