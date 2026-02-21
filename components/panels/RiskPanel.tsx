'use client';

import { useState, useEffect } from 'react';
import { Shield, Loader2 } from 'lucide-react';
import { useRiskStore } from '@/store/riskStore';
import { useEditorStore } from '@/store/editorStore';
import { MOCK_SCAN_RESULT } from '@/data/mockScanResult';
import type { Vulnerability, Severity } from '@/types';

const SEVERITY_COLORS: Record<Severity, string> = {
  critical: '#EF4444',
  high: '#F97316',
  medium: '#EAB308',
  low: '#3B82F6',
  info: '#6B7280',
};

function RiskScoreCircle({ score, animate = false }: { score: number; animate?: boolean }) {
  const [displayScore, setDisplayScore] = useState(animate ? 0 : score);

  useEffect(() => {
    if (!animate) {
      setDisplayScore(score);
      return;
    }
    const duration = 800;
    const start = 0;
    const startTime = Date.now();
    const animateScore = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 2);
      setDisplayScore(Math.round(start + (score - start) * eased));
      if (progress < 1) requestAnimationFrame(animateScore);
    };
    requestAnimationFrame(animateScore);
  }, [score, animate]);

  const color =
    displayScore > 70 ? '#EF4444' : displayScore > 50 ? '#F97316' : '#22C55E';
  const circumference = 2 * Math.PI * 45;
  const offset = circumference - (displayScore / 100) * circumference;

  return (
    <div className="relative w-28 h-28 mx-auto">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
        <circle
          cx="50"
          cy="50"
          r="45"
          fill="none"
          stroke="#1F1F1F"
          strokeWidth="8"
        />
        <circle
          cx="50"
          cy="50"
          r="45"
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-300"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold" style={{ color }}>
          {displayScore}
        </span>
        <span className="text-xs text-gray-400">Risk Score</span>
      </div>
    </div>
  );
}

function FixModal({
  vuln,
  code,
  onClose,
  onFix,
}: {
  vuln: Vulnerability;
  code: string;
  onClose: () => void;
  onFix: () => void;
}) {
  const { setFixStatus } = useRiskStore();
  const [isFixing, setIsFixing] = useState(false);

  const beforeCode = code
    ? code.split('\n').slice(vuln.line - 1, vuln.endLine).join('\n')
    : '// Vulnerable code at lines ' + vuln.line + '-' + vuln.endLine;

  const handleFix = () => {
    setIsFixing(true);
    setFixStatus('fixing');
    setTimeout(() => {
      onFix();
      setFixStatus('complete');
      onClose();
    }, 1500);
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={onClose}>
      <div
        className="bg-sential-surface border border-sential-border rounded-lg w-full max-w-2xl max-h-[80vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 border-b border-sential-border flex justify-between items-center">
          <h3 className="font-semibold text-lg">
            {vuln.type} — {vuln.severity}
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white text-2xl leading-none"
          >
            ×
          </button>
        </div>
        <div className="p-4 overflow-y-auto flex-1 space-y-4">
          <p className="text-gray-300 text-sm">{vuln.description}</p>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-xs text-gray-500 mb-1">Before</div>
              <pre className="bg-[#0A0A0A] p-3 rounded text-xs text-red-400/90 overflow-x-auto border border-sential-border whitespace-pre-wrap">
                {beforeCode}
              </pre>
            </div>
            <div>
              <div className="text-xs text-gray-500 mb-1">After</div>
              <pre className="bg-[#0A0A0A] p-3 rounded text-xs text-green-400 overflow-x-auto border border-sential-border whitespace-pre-wrap">
                {vuln.fixPreview || '// Fix will be applied'}
              </pre>
            </div>
          </div>
          {vuln.explanation && (
            <p className="text-sm text-gray-400">{vuln.explanation}</p>
          )}
        </div>
        <div className="p-4 border-t border-sential-border">
          <button
            onClick={handleFix}
            disabled={isFixing}
            className="w-full py-2 rounded bg-sential-purple hover:bg-purple-600 disabled:opacity-50 text-white font-medium flex items-center justify-center gap-2"
          >
            {isFixing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Fixing...
              </>
            ) : (
              'Fix Now'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function RiskPanel() {
  const {
    scanResult,
    scanStatus,
    removeVulnerability,
  } = useRiskStore();
  const { activeFile, getCode } = useEditorStore();
  const [fixModalVuln, setFixModalVuln] = useState<Vulnerability | null>(null);
  const [animatedScore, setAnimatedScore] = useState(false);

  useEffect(() => {
    if (scanStatus === 'complete' && scanResult) {
      setAnimatedScore(true);
    }
  }, [scanStatus, scanResult]);

  const vulnerabilities = scanResult?.vulnerabilities ?? [];
  const summary = vulnerabilities.reduce(
    (acc, v) => {
      acc[v.severity] = (acc[v.severity] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  if (scanStatus === 'idle') {
    return (
      <div className="h-full flex flex-col items-center justify-center p-6 text-center">
        <Shield className="w-16 h-16 text-gray-600 mb-4" />
        <p className="text-gray-400 font-medium">No scan results yet</p>
        <p className="text-gray-500 text-sm mt-1">
          Click &apos;Scan Contract&apos; to analyze your code
        </p>
      </div>
    );
  }

  if (scanStatus === 'scanning') {
    return (
      <div className="h-full flex flex-col items-center justify-center p-6">
        <Loader2 className="w-12 h-12 text-sential-purple animate-spin mb-4" />
        <p className="text-gray-400 font-medium">Analyzing contract...</p>
        <div className="mt-6 space-y-2 w-full max-w-[200px]">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-3 bg-sential-border rounded animate-pulse"
              style={{ width: `${60 + i * 15}%` }}
            />
          ))}
        </div>
      </div>
    );
  }

  if (scanStatus === 'complete' && scanResult) {
    return (
      <div className="h-full flex flex-col overflow-hidden">
        {fixModalVuln && (
          <FixModal
            vuln={fixModalVuln}
            code={activeFile ? getCode(activeFile) || '' : ''}
            onClose={() => setFixModalVuln(null)}
            onFix={() => removeVulnerability(fixModalVuln.id)}
          />
        )}
        <div className="p-4 flex-shrink-0">
          <RiskScoreCircle score={scanResult.riskScore} animate={animatedScore} />
        </div>
        <div className="px-4 pb-2 flex gap-2 flex-wrap">
          {(['critical', 'high', 'medium', 'low'] as const).map((sev) => (
            <span
              key={sev}
              className="px-2 py-0.5 rounded text-xs font-medium"
              style={{
                backgroundColor: `${SEVERITY_COLORS[sev]}22`,
                color: SEVERITY_COLORS[sev],
              }}
            >
              {sev}: {summary[sev] || 0}
            </span>
          ))}
        </div>
        <div className="flex-1 overflow-y-auto px-4 space-y-2">
          {vulnerabilities.map((vuln) => (
            <div
              key={vuln.id}
              className="p-3 rounded border border-sential-border bg-[#0A0A0A] hover:border-gray-600 transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <span
                    className="inline-block px-1.5 py-0.5 rounded text-xs font-medium mb-1"
                    style={{
                      backgroundColor: `${SEVERITY_COLORS[vuln.severity]}22`,
                      color: SEVERITY_COLORS[vuln.severity],
                    }}
                  >
                    {vuln.severity}
                  </span>
                  <p className="text-sm font-medium text-white truncate">{vuln.type}</p>
                  <p className="text-xs text-gray-500">
                    Line {vuln.line} · {vuln.exploitProbability}% exploit probability
                  </p>
                </div>
                <button
                  onClick={() => setFixModalVuln(vuln)}
                  className="flex-shrink-0 px-2 py-1 rounded border border-sential-purple text-sential-purple text-xs hover:bg-sential-purple/20 transition-colors"
                >
                  View Fix
                </button>
              </div>
            </div>
          ))}
        </div>
        <div className="p-4 border-t border-sential-border flex-shrink-0">
          <button className="w-full py-2 rounded bg-sential-purple hover:bg-purple-600 text-white font-medium">
            Generate Report
          </button>
        </div>
      </div>
    );
  }

  return null;
}
