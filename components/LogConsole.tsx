import React, { useEffect, useRef } from 'react';
import { Log } from '../types';
import { TerminalIcon } from './icons';

interface LogConsoleProps {
  logs: Log[];
}

const LogConsole: React.FC<LogConsoleProps> = ({ logs }) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  return (
    <div className="bg-black/50 rounded-lg border border-gray-700 overflow-hidden font-mono text-sm">
      <div className="bg-gray-800/50 px-4 py-2 border-b border-gray-700 flex items-center gap-2 text-gray-400">
        <TerminalIcon />
        <span>Console Output</span>
      </div>
      <div className="h-64 overflow-y-auto p-4 space-y-2">
        {logs.length === 0 && (
          <div className="text-gray-600 italic">Waiting for process to start...</div>
        )}
        {logs.map((log, idx) => (
          <div key={idx} className="flex gap-3 animate-fade-in">
            <span className="text-gray-500 shrink-0">
              {log.timestamp.toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </span>
            <span
              className={`
                break-words
                ${log.type === 'error' ? 'text-red-400' : ''}
                ${log.type === 'success' ? 'text-green-400' : ''}
                ${log.type === 'info' ? 'text-gray-300' : ''}
              `}
            >
              {log.message}
            </span>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  );
};

export default LogConsole;