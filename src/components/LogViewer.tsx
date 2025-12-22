import React, { useEffect, useRef } from 'react';
import { LogEntry } from '../types';

interface LogViewerProps {
  logs: LogEntry[];
}

const LogViewer: React.FC<LogViewerProps> = ({ logs }) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  return (
    <div className="bg-slate-950/80 border border-white/5 rounded-3xl p-6 h-64 overflow-hidden flex flex-col shadow-inner backdrop-blur-md">
      <div className="flex items-center gap-2 mb-4 pb-4 border-b border-white/5">
        <div className="flex gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-rose-500/80"></div>
          <div className="w-2.5 h-2.5 rounded-full bg-amber-500/80"></div>
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/80"></div>
        </div>
        <span className="text-[10px] text-slate-500 font-mono ml-3 font-bold uppercase tracking-widest">engine_runtime_log.txt</span>
      </div>
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto font-mono text-[10px] space-y-2 leading-relaxed custom-scrollbar"
      >
        {logs.map((log, idx) => (
          <div key={idx} className="flex gap-3 font-medium">
            <span className="text-slate-600 select-none">[{log.timestamp}]</span>
            <span className={
              log.type === 'success' ? 'text-emerald-400' :
                log.type === 'error' ? 'text-rose-400' :
                  log.type === 'warning' ? 'text-amber-400' :
                    'text-cyan-400'
            }>
              {log.message}
            </span>
          </div>
        ))}
        {logs.length === 0 && (
          <div className="h-full flex items-center justify-center">
            <span className="text-slate-700 italic">QuantRetro Engine Ready...</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default LogViewer;
