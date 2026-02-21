import { create } from 'zustand';
import { ScanResult, ScanStatus, Vulnerability, FixStatus } from '@/types';

interface RiskStore {
  scanResult: ScanResult | null;
  scanStatus: ScanStatus;
  fixStatus: FixStatus;
  selectedVulnerability: Vulnerability | null;
  heatmapEnabled: boolean;
  setScanResult: (result: ScanResult | null) => void;
  setScanStatus: (status: ScanStatus) => void;
  setFixStatus: (status: FixStatus) => void;
  setSelectedVulnerability: (vuln: Vulnerability | null) => void;
  toggleHeatmap: () => void;
  clearScan: () => void;
  removeVulnerability: (id: string) => void;
}

export const useRiskStore = create<RiskStore>((set) => ({
  scanResult: null,
  scanStatus: 'idle',
  fixStatus: 'idle',
  selectedVulnerability: null,
  heatmapEnabled: true,
  setScanResult: (result) => set({ scanResult: result }),
  setScanStatus: (status) => set({ scanStatus: status }),
  setFixStatus: (status) => set({ fixStatus: status }),
  setSelectedVulnerability: (vuln) => set({ selectedVulnerability: vuln }),
  toggleHeatmap: () => set((state) => ({ heatmapEnabled: !state.heatmapEnabled })),
  clearScan: () => set({ scanResult: null, scanStatus: 'idle', selectedVulnerability: null }),
  removeVulnerability: (id) =>
    set((state) => {
      if (!state.scanResult) return state;
      const vulnerabilities = state.scanResult.vulnerabilities.filter((v) => v.id !== id);
      const riskScore = Math.max(0, state.scanResult.riskScore - 8);
      return {
        scanResult: {
          ...state.scanResult,
          vulnerabilities,
          riskScore,
        },
        selectedVulnerability: state.selectedVulnerability?.id === id ? null : state.selectedVulnerability,
      };
    }),
}));
