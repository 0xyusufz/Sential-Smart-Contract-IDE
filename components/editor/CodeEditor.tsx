'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Editor, { OnMount } from '@monaco-editor/react';
import type { editor } from 'monaco-editor';
import { useEditorStore } from '@/store/editorStore';
import { useRiskStore } from '@/store/riskStore';
import { MOCK_CONTRACT } from '@/data/mockScanResult';
import { useEditorDecorations } from './EditorDecorations';

function registerSolidityLanguage(monaco: typeof import('monaco-editor')) {
  monaco.languages.register({ id: 'sol' });
  monaco.languages.setMonarchTokensProvider('sol', {
    defaultToken: '',
    tokenPostfix: '.sol',
    keywords: [
      'contract', 'interface', 'library', 'function', 'constructor', 'modifier',
      'returns', 'return', 'if', 'else', 'for', 'while', 'do', 'break', 'continue',
      'pragma', 'import', 'mapping', 'struct', 'enum', 'event', 'emit',
      'address', 'uint256', 'uint', 'int', 'bool', 'string', 'bytes', 'bytes32',
      'payable', 'view', 'pure', 'memory', 'storage', 'calldata',
      'require', 'assert', 'revert', 'msg', 'block', 'tx',
      'public', 'private', 'internal', 'external',
    ],
    operators: ['=', '>', '<', '!', '~', '?', ':', '==', '<=', '>=', '!=', '&&', '||', '++', '--', '+', '-', '*', '/', '%'],
    tokenizer: {
      root: [
        [/[a-zA-Z_]\w*/, {
          cases: {
            '@keywords': 'keyword',
            '@default': 'identifier',
          },
        }],
        [/\d+/, 'number'],
        [/["'][^"']*["']/, 'string'],
        [/\/\/.*$/, 'comment'],
        [/\/\*/, 'comment', '@comment'],
      ],
      comment: [
        [/[^\/*]+/, 'comment'],
        [/\*\//, 'comment', '@pop'],
        [/[\/*]/, 'comment'],
      ],
    },
  });
}

export default function CodeEditor() {
  const [mountedEditor, setMountedEditor] = useState<editor.IStandaloneCodeEditor | null>(null);
  const { activeFile, getCode, setCode, setSelectedLine, selectedLine, files } = useEditorStore();
  const { scanResult, heatmapEnabled, setSelectedVulnerability } = useRiskStore();

  const displayValue = activeFile ? (getCode(activeFile) || (activeFile.includes('VulnerableBank') ? MOCK_CONTRACT : '')) : '// Select a file';

  const showDecorations = activeFile?.includes('VulnerableBank') ?? false;
  useEditorDecorations(mountedEditor, showDecorations ? scanResult : null, heatmapEnabled);

  useEffect(() => {
    if (!scanResult || selectedLine === null) return;
    const vuln = scanResult.vulnerabilities.find(
      (v) => selectedLine >= v.line && selectedLine <= v.endLine
    );
    setSelectedVulnerability(vuln ?? null);
  }, [selectedLine, scanResult, setSelectedVulnerability]);

  const handleEditorMount: OnMount = useCallback(
    (editor, monaco) => {
      setMountedEditor(editor);

      registerSolidityLanguage(monaco);

      monaco.editor.defineTheme('sential-dark', {
        base: 'vs-dark',
        inherit: true,
        rules: [],
        colors: {
          'editor.background': '#0A0A0A',
          'editor.lineNumber.foreground': '#404040',
          'editor.lineNumber.activeForeground': '#808080',
          'editor.lineHighlightBackground': '#141414',
        },
      });
      monaco.editor.setTheme('sential-dark');

      const model = editor.getModel();
      if (model) {
        model.setValue(displayValue);
      }

      editor.onDidChangeModelContent(() => {
        const value = editor.getValue();
        if (activeFile) setCode(activeFile, value);
      });

      editor.onDidChangeCursorPosition((e) => {
        setSelectedLine(e.position.lineNumber);
      });
    },
    [setCode, setSelectedLine, activeFile]
  );

  useEffect(() => {
    const editor = mountedEditor;
    if (!editor || !activeFile) return;

    const model = editor.getModel();
    if (!model) return;

    const newContent = getCode(activeFile) || (activeFile.includes('VulnerableBank') ? MOCK_CONTRACT : '');
    if (model.getValue() !== newContent) {
      model.setValue(newContent);
    }
  }, [activeFile, mountedEditor, getCode, files]);

  return (
    <div className="monaco-editor-container h-full">
      {activeFile ? (
        <Editor
          key={activeFile}
          height="100%"
          language="sol"
          value={displayValue}
          theme="sential-dark"
          onMount={handleEditorMount}
          options={{
            minimap: { enabled: false },
            fontSize: 14,
            lineHeight: 22,
            padding: { top: 12 },
            glyphMargin: true,
            scrollBeyondLastLine: false,
          }}
        />
      ) : (
        <div className="h-full flex items-center justify-center text-gray-500 text-sm">
          Select a file from the explorer
        </div>
      )}
    </div>
  );
}
