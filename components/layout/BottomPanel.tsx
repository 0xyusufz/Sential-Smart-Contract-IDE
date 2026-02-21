'use client';

import { useState, useEffect } from 'react';
import { useRiskStore } from '@/store/riskStore';
import { useLogStore } from '@/store/logStore';

type Tab = 'output' | 'json' | 'console';

export default function BottomPanel() {
  const [activeTab, setActiveTab] = useState<Tab>('output');
  const { scanStatus, scanResult } = useRiskStore();
  const { logs } = useLogStore();

  useEffect(() => {
    if (scanStatus === 'scanning') {
      setActiveTab('output');
    }
  }, [scanStatus]);

  return (
    <div
      className="h-[180px] flex flex-col border-t border-sential-border"
      style={{ backgroundColor: '#0A0A0A' }}
    >
      <div className="flex border-b border-sential-border">
        {(['output', 'json', 'console'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-medium capitalize transition-colors ${
              activeTab === tab
                ? 'text-sential-purple border-b-2 border-sential-purple'
                : 'text-gray-400 hover:text-gray-300'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-auto p-3 font-mono text-sm">
        {activeTab === 'output' && (
          <div className="space-y-1">
            {logs.length === 0 && scanStatus === 'idle' && (
              <div className="text-gray-500">No output yet. Click &apos;Scan Contract&apos; to analyze. Check logs stream in the bottom panel when scanning.</div>
            )}
            {logs.map((line, i) => (
              <div
                key={i}
                className={
                  line.startsWith('✔')
                    ? 'text-green-500'
                    : line.startsWith('→')
                    ? 'text-gray-400'
                    : 'text-gray-500'
                }
              >
                {line}
              </div>
            ))}
          </div>
        )}
        {activeTab === 'json' && (
          <pre className="text-gray-400 text-xs overflow-auto whitespace-pre-wrap break-words">
            {scanResult
              ? JSON.stringify(scanResult, null, 2)
              : 'No scan result. Run a scan first.'}
          </pre>
        )}
        {activeTab === 'console' && (
          <div className="text-gray-500">Ready.</div>
        )}
      </div>
    </div>
  );
}
