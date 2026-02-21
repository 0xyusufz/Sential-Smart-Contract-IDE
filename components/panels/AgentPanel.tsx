'use client';

import { useState, useRef, useEffect } from 'react';
import { Bot, Send, Wrench, FileCode, Shield, Copy, Check } from 'lucide-react';
import { useAgentStore } from '@/store/agentStore';
import { useEditorStore } from '@/store/editorStore';
import { useRiskStore } from '@/store/riskStore';
import type { AgentMessage, AgentAction } from '@/types';

function getContextAwareResponse(
  userMessage: string,
  activeFile: string | null,
  scanResult: ReturnType<typeof useRiskStore.getState>['scanResult']
): Partial<AgentMessage> {
  const lower = userMessage.toLowerCase();
  const hasVulns = scanResult && scanResult.vulnerabilities.length > 0;

  if (lower.includes('fix') || lower.includes('reentrancy') || lower.includes('vulnerability')) {
    const vuln = hasVulns ? scanResult!.vulnerabilities[0] : null;
    return {
      content: vuln
        ? `I've identified the **${vuln.type}** vulnerability at line ${vuln.line}. Here's the fix:`
        : 'Run a scan first to identify vulnerabilities. I can then suggest fixes.',
      codeBlock: vuln?.fixPreview,
      suggestedActions: vuln
        ? [{ type: 'apply_fix', label: 'Apply fix to editor', payload: { vulnerabilityId: vuln.id } }]
        : undefined,
    };
  }

  if (lower.includes('explain') || lower.includes('what') || lower.includes('how')) {
    return {
      content: "I'm analyzing your contract. The key security patterns to understand:\n\n1. **Reentrancy**: Always update state before external calls\n2. **Overflow**: Use Solidity 0.8+ or SafeMath\n3. **tx.origin**: Never use for auth—use msg.sender",
      suggestedActions: [{ type: 'explain', label: 'Explain current selection' }],
    };
  }

  if (lower.includes('refactor') || lower.includes('improve') || lower.includes('clean')) {
    return {
      content: 'I can refactor your code. Suggested improvements:\n\n- Extract repeated logic into modifiers\n- Add NatSpec documentation\n- Use custom errors (Solidity 0.8.4+)',
      codeBlock: `// Example: Custom error
error InsufficientBalance(uint256 requested, uint256 available);
// Use: revert InsufficientBalance(amount, balances[msg.sender]);`,
      suggestedActions: [{ type: 'refactor', label: 'Apply refactor' }],
    };
  }

  if (lower.includes('test') || lower.includes('unit')) {
    return {
      content: 'I can generate unit tests for your contract. Here\'s a test structure:',
      codeBlock: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "forge-std/Test.sol";
import "../src/VulnerableBank.sol";

contract VulnerableBankTest is Test {
    VulnerableBank bank;
    
    function setUp() public {
        bank = new VulnerableBank();
    }
    
    function test_Deposit() public {
        vm.deal(address(this), 1 ether);
        bank.deposit{value: 1 ether}();
        assertEq(bank.getBalance(), 1 ether);
    }
}`,
      suggestedActions: [{ type: 'generate_tests', label: 'Create test file' }],
    };
  }

  if (lower.includes('review') || lower.includes('audit')) {
    return {
      content: hasVulns
        ? `I've reviewed your contract. Found **${scanResult!.vulnerabilities.length}** issues. Critical: ${scanResult!.vulnerabilities.filter((v) => v.severity === 'critical').length}. Run a full scan for details.`
        : 'Run "Scan Contract" first. I\'ll then provide a full security review with prioritized fixes.',
      suggestedActions: [{ type: 'review', label: 'Full security review' }],
    };
  }

  return {
    content: "I'm your Solidity coding agent. I can:\n\n• **Fix vulnerabilities** — Apply patches from scan results\n• **Explain code** — Clarify security patterns\n• **Refactor** — Improve structure and readability\n• **Generate tests** — Create Foundry/Hardhat tests\n• **Review** — Full security audit\n\nWhat would you like me to do?",
    suggestedActions: [
      { type: 'apply_fix', label: 'Fix issues' },
      { type: 'explain', label: 'Explain code' },
      { type: 'refactor', label: 'Refactor' },
      { type: 'generate_tests', label: 'Generate tests' },
    ],
  };
}

export default function AgentPanel() {
  const { messages, addMessage, isLoading, setLoading, model } = useAgentStore();
  const { activeFile, getCode, setCode } = useEditorStore();
  const { scanResult } = useRiskStore();
  const [input, setInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const handleAction = (action: AgentAction) => {
    if (action.type === 'apply_fix' && action.payload?.vulnerabilityId && activeFile && scanResult) {
      const vuln = scanResult.vulnerabilities.find((v) => v.id === action.payload!.vulnerabilityId);
      if (vuln?.fixPreview) {
        const code = getCode(activeFile);
        const lines = code.split('\n');
        const before = lines.slice(0, vuln.line - 1).join('\n');
        const after = lines.slice(vuln.endLine).join('\n');
        const fixed = `${before}\n${vuln.fixPreview}\n${after}`;
        setCode(activeFile, fixed);
        addMessage({
          id: `agent-${Date.now()}`,
          role: 'assistant',
          content: '✓ Fix applied to your code. Review the changes in the editor.',
          timestamp: new Date().toISOString(),
        });
      }
    }
  };

  const handleSend = () => {
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;

    addMessage({
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    });
    setInput('');
    setLoading(true);

    setTimeout(() => {
      const response = getContextAwareResponse(trimmed, activeFile, scanResult);
      addMessage({
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: response.content || "I'm here to help. Try asking me to fix vulnerabilities, explain code, or generate tests.",
        timestamp: new Date().toISOString(),
        codeBlock: response.codeBlock,
        suggestedActions: response.suggestedActions,
      });
      setLoading(false);
    }, 1200);
  };

  const copyCode = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const displayMessages: AgentMessage[] =
    messages.length > 0
      ? messages
      : [
          {
            id: 'welcome',
            role: 'assistant',
            content:
              "I'm your **coding agent** for Solidity. I can fix vulnerabilities, explain code, refactor, and generate tests.\n\nTry: \"Fix the reentrancy issue\" or \"Generate unit tests\"",
            timestamp: new Date().toISOString(),
            suggestedActions: [
              { type: 'apply_fix', label: 'Fix vulnerabilities' },
              { type: 'explain', label: 'Explain code' },
              { type: 'generate_tests', label: 'Generate tests' },
            ],
          },
        ];

  return (
    <div className="h-full flex flex-col min-h-[200px]">
      <div className="p-3 border-b border-sential-border flex items-center gap-2 flex-shrink-0">
        <Bot className="w-5 h-5 text-sential-purple" />
        <span className="font-semibold text-sm">AI Coding Agent</span>
        <span className="ml-auto px-2 py-0.5 rounded text-xs bg-sential-purple/20 text-sential-purple">
          {model}
        </span>
      </div>
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-3">
        {displayMessages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.role === 'assistant' && (
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-sential-purple/20 flex items-center justify-center">
                <Wrench className="w-4 h-4 text-sential-purple" />
              </div>
            )}
            <div
              className={`max-w-[90%] ${msg.role === 'user' ? 'order-2' : ''}`}
            >
              <div
                className={`px-3 py-2 rounded-lg text-sm ${
                  msg.role === 'user'
                    ? 'bg-sential-purple text-white'
                    : 'bg-[#1A1A1A] text-gray-200 border border-sential-border'
                }`}
              >
                <div className="whitespace-pre-wrap prose prose-invert prose-sm max-w-none">
                  {msg.content.split('**').map((part, i) =>
                    i % 2 === 1 ? (
                      <strong key={i} className="text-white font-semibold">
                        {part}
                      </strong>
                    ) : (
                      <span key={i}>{part}</span>
                    )
                  )}
                </div>
                {msg.codeBlock && (
                  <div className="mt-2 relative">
                    <pre className="bg-[#0A0A0A] p-3 rounded text-xs overflow-x-auto border border-sential-border text-green-400">
                      {msg.codeBlock}
                    </pre>
                    <button
                      onClick={() => copyCode(msg.codeBlock!, msg.id)}
                      className="absolute top-2 right-2 p-1 rounded hover:bg-white/10 text-gray-400"
                    >
                      {copiedId === msg.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    </button>
                  </div>
                )}
                {msg.suggestedActions && msg.suggestedActions.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {msg.suggestedActions.map((action, i) => (
                      <button
                        key={i}
                        onClick={() => handleAction(action)}
                        className="flex items-center gap-1 px-2 py-1 rounded border border-sential-purple text-sential-purple text-xs hover:bg-sential-purple/20 transition-colors"
                      >
                        {action.type === 'apply_fix' && <Shield className="w-3 h-3" />}
                        {action.type === 'refactor' && <FileCode className="w-3 h-3" />}
                        {action.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex gap-2 justify-start">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-sential-purple/20 flex items-center justify-center">
              <Wrench className="w-4 h-4 text-sential-purple" />
            </div>
            <div className="px-3 py-2 rounded-lg bg-[#1A1A1A] border border-sential-border">
              <span className="inline-block w-2 h-2 rounded-full bg-sential-purple animate-pulse" />
            </div>
          </div>
        )}
      </div>
      <div className="p-3 border-t border-sential-border flex-shrink-0">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
            placeholder="Fix vulnerabilities, explain code, refactor, generate tests..."
            className="flex-1 bg-[#0A0A0A] border border-sential-border rounded px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-sential-purple"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className="p-2 rounded bg-sential-purple hover:bg-purple-600 disabled:opacity-50 disabled:cursor-not-allowed text-white transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
