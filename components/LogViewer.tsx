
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
    <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 h-64 overflow-hidden flex flex-col shadow-inner">
      <div className="flex items-center gap-2 mb-2 pb-2 border-b border-gray-800">
        <div className="w-3 h-3 rounded-full bg-red-500"></div>
        <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
        <div className="w-3 h-3 rounded-full bg-green-500"></div>
        <span className="text-xs text-gray-500 font-mono-code ml-2">analysis_engine.py - output_logs</span>
      </div>
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto font-mono-code text-[11px] space-y-1 leading-relaxed"
      >
        {logs.map((log, idx) => (
          <div key={idx} className="flex gap-2">
            <span className="text-gray-600">[{log.timestamp}]</span>
            <span className={
              log.type === 'success' ? 'text-emerald-400' :
              log.type === 'error' ? 'text-rose-400' :
              log.type === 'warning' ? 'text-amber-400' :
              'text-blue-400'
            }>
              {log.message}
            </span>
          </div>
        ))}
        {logs.length === 0 && <span className="text-gray-700 italic">Waiting for analysis to start...</span>}
      </div>
    </div>
  );
};

export default LogViewer;
