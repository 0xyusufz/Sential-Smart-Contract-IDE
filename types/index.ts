export type Severity = 'critical' | 'high' | 'medium' | 'low' | 'info';

export interface Vulnerability {
  id: string;
  type: string;
  severity: Severity;
  description: string;
  line: number;
  endLine: number;
  column?: number;
  tool: 'slither' | 'solhint';
  fixable: boolean;
  exploitProbability: number; // 0-100
  fixPreview?: string;
  explanation?: string;
}

export interface HeatmapEntry {
  line: number;
  contribution: number; // 0-100
}

export interface ScanResult {
  riskScore: number; // 0-100
  vulnerabilities: Vulnerability[];
  heatmap: HeatmapEntry[];
  scanDuration: number;
  timestamp: string;
}

export interface AgentAction {
  type: 'apply_fix' | 'explain' | 'refactor' | 'generate_tests' | 'review';
  label: string;
  payload?: { vulnerabilityId?: string; code?: string };
}

export interface AgentMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  codeBlock?: string;
  suggestedActions?: AgentAction[];
}

export type ScanStatus = 'idle' | 'scanning' | 'complete' | 'error';
export type FixStatus = 'idle' | 'fixing' | 'verifying' | 'complete' | 'failed';
