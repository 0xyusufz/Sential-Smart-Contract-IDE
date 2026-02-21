'use client';

import { Shield, Loader2, Check } from 'lucide-react';
import { useRiskStore } from '@/store/riskStore';
import { useAgentStore } from '@/store/agentStore';
import { useLogStore } from '@/store/logStore';
import { MOCK_SCAN_RESULT } from '@/data/mockScanResult';

const SCAN_LOG_LINES = [
  '→ Running Slither analysis...',
  '→ Running Solhint linter...',
  '→ Computing risk scores...',
  '→ Generating heatmap...',
  '✔ Scan complete. Found 5 vulnerabilities.',
];

export default function Navbar() {
  const {
    scanStatus,
    scanResult,
    setScanResult,
    setScanStatus,
    heatmapEnabled,
    toggleHeatmap,
  } = useRiskStore();
  const { model, setModel } = useAgentStore();
  const { clearLogs, addLog, setStreaming } = useLogStore();

  const handleScan = async () => {
    setScanStatus('scanning');
    clearLogs();
    setStreaming(true);
    addLog('→ Scan started. Check logs stream in the bottom panel.');

    for (let i = 0; i < SCAN_LOG_LINES.length; i++) {
      await new Promise((r) => setTimeout(r, 500));
      addLog(SCAN_LOG_LINES[i]);
    }

    await new Promise((r) => setTimeout(r, 200));
    setScanResult(MOCK_SCAN_RESULT);
    setScanStatus('complete');
    setStreaming(false);
  };

  return (
    <nav
      className="flex items-center justify-between px-4 h-[52px] border-b border-sential-border"
      style={{ backgroundColor: '#0F0F0F' }}
    >
      <div className="flex items-center gap-2">
        <Shield className="w-6 h-6" style={{ color: '#7C3AED' }} />
        <span className="font-semibold text-lg text-white">Sential</span>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={handleScan}
          disabled={scanStatus === 'scanning'}
          className="flex items-center gap-2 px-4 py-2 rounded bg-sential-purple hover:bg-purple-600 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium transition-colors"
        >
          {scanStatus === 'scanning' ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Scanning...
            </>
          ) : (
            'Scan Contract'
          )}
        </button>
        <button
          disabled={!scanResult}
          className="px-4 py-2 rounded border border-sential-border hover:bg-white/5 disabled:opacity-40 disabled:cursor-not-allowed text-sm font-medium transition-colors"
        >
          Fix All Issues
        </button>
        <button
          disabled={!scanResult}
          className="px-4 py-2 rounded border border-sential-border hover:bg-white/5 disabled:opacity-40 disabled:cursor-not-allowed text-sm font-medium transition-colors"
        >
          Generate Report
        </button>
        {scanStatus === 'complete' && scanResult && (
          <div className="flex items-center gap-2 ml-2">
            <Check className="w-4 h-4 text-green-500" />
            <span className="text-sm text-green-500">Scan Complete</span>
            <span
              className="px-2 py-0.5 rounded text-xs font-medium"
              style={{
                backgroundColor:
                  scanResult.riskScore > 70
                    ? 'rgba(239, 68, 68, 0.2)'
                    : scanResult.riskScore > 50
                    ? 'rgba(249, 115, 22, 0.2)'
                    : 'rgba(34, 197, 94, 0.2)',
                color:
                  scanResult.riskScore > 70
                    ? '#EF4444'
                    : scanResult.riskScore > 50
                    ? '#F97316'
                    : '#22C55E',
              }}
            >
              {scanResult.riskScore} Risk
            </span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-4">
        <select
          value={model}
          onChange={(e) => setModel(e.target.value)}
          className="bg-sential-surface border border-sential-border rounded px-3 py-1.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-sential-purple"
        >
          <option value="claude-3-5-sonnet">claude-3-5-sonnet</option>
          <option value="gpt-4o">gpt-4o</option>
          <option value="gemini-1.5-pro">gemini-1.5-pro</option>
        </select>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-400">Heatmap</span>
          <button
            onClick={toggleHeatmap}
            className={`relative w-10 h-5 rounded-full transition-colors ${
              heatmapEnabled ? 'bg-sential-purple' : 'bg-gray-600'
            }`}
          >
            <span
              className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${
                heatmapEnabled ? 'left-6' : 'left-0.5'
              }`}
            />
          </button>
        </div>
      </div>
    </nav>
  );
}
