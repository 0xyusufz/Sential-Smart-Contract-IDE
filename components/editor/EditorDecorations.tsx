'use client';

import { useEffect, useRef } from 'react';
import type { editor } from 'monaco-editor';
import type { ScanResult } from '@/types';

export function useEditorDecorations(
  editor: editor.IStandaloneCodeEditor | null,
  scanResult: ScanResult | null,
  heatmapEnabled: boolean
) {
  const decorationsRef = useRef<string[]>([]);

  useEffect(() => {
    if (!editor) return;

    const model = editor.getModel();
    if (!model) return;

    const newDecorations: editor.IModelDeltaDecoration[] = [];

    if (scanResult) {
      const lineCount = model.getLineCount();
      if (heatmapEnabled && scanResult.heatmap.length > 0) {
        const heatmapByLine = new Map(scanResult.heatmap.map((h) => [h.line, h.contribution]));
        heatmapByLine.forEach((contribution, line) => {
          if (line < 1 || line > lineCount) return;
          let className = '';
          if (contribution > 30) className = 'monaco-heatmap-high';
          else if (contribution > 15) className = 'monaco-heatmap-medium';
          else if (contribution > 5) className = 'monaco-heatmap-low';
          if (className) {
            newDecorations.push({
              range: { startLineNumber: line, startColumn: 1, endLineNumber: line, endColumn: 1 },
              options: {
                isWholeLine: true,
                className,
                stickiness: 1,
              },
            });
          }
        });
      }

      scanResult.vulnerabilities.forEach((vuln) => {
        const safeEndLine = Math.min(vuln.endLine, lineCount);
        const safeStartLine = Math.min(vuln.line, lineCount);
        if (safeStartLine < 1 || safeEndLine < 1) return;
        const range = {
          startLineNumber: safeStartLine,
          startColumn: 1,
          endLineNumber: safeEndLine,
          endColumn: model.getLineMaxColumn(safeEndLine),
        };
        newDecorations.push({
          range,
          options: {
            inlineClassName: `monaco-severity-${vuln.severity}`,
            glyphMarginClassName: 'codicon codicon-warning',
            hoverMessage: { value: `**${vuln.type}** (${vuln.severity})\n\n${vuln.description}` },
            stickiness: 1,
          },
        });
      });
    }

    decorationsRef.current = editor.deltaDecorations(decorationsRef.current, newDecorations);
  }, [editor, scanResult, heatmapEnabled]);
}
