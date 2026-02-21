import { ScanResult } from '@/types';

// Line numbers match MOCK_CONTRACT exactly (VulnerableBank.sol)
export const MOCK_SCAN_RESULT: ScanResult = {
  riskScore: 78,
  scanDuration: 2340,
  timestamp: new Date().toISOString(),
  vulnerabilities: [
    {
      id: 'vuln-001',
      type: 'Reentrancy',
      severity: 'critical',
      description: 'External call before state update. Potential reentrancy attack vector similar to DAO hack.',
      line: 20,
      endLine: 23,
      tool: 'slither',
      fixable: true,
      exploitProbability: 87,
      fixPreview: `// Fixed: State updated before external call
balances[msg.sender] = 0;
(bool success, ) = msg.sender.call{value: amount}("");
require(success, "Transfer failed");`,
      explanation: 'Move the balance update before the external call to prevent reentrancy.',
    },
    {
      id: 'vuln-002',
      type: 'Integer Overflow',
      severity: 'high',
      description: 'Arithmetic operation can overflow without SafeMath or Solidity 0.8.x checks.',
      line: 30,
      endLine: 32,
      tool: 'slither',
      fixable: true,
      exploitProbability: 62,
      fixPreview: `// Fixed: Use checked arithmetic
uint256 newBalance = balances[recipient] + amount; // Solidity 0.8.x auto-checks`,
      explanation: 'Upgrade to Solidity 0.8.x or use SafeMath library for overflow protection.',
    },
    {
      id: 'vuln-003',
      type: 'Unchecked Return Value',
      severity: 'medium',
      description: 'Return value of external call not checked. Failed calls will be silently ignored.',
      line: 38,
      endLine: 39,
      tool: 'slither',
      fixable: true,
      exploitProbability: 41,
      fixPreview: `(bool success, ) = recipient.call{value: amount}("");
require(success, "Transfer failed");`,
      explanation: 'Always check the return value of low-level calls.',
    },
    {
      id: 'vuln-004',
      type: 'Missing Event Emission',
      severity: 'low',
      description: 'State-changing function does not emit an event, reducing contract transparency.',
      line: 44,
      endLine: 47,
      tool: 'solhint',
      fixable: true,
      exploitProbability: 12,
      fixPreview: `emit Transfer(from, to, amount); // Add this line`,
      explanation: 'Emit events for all state-changing operations.',
    },
    {
      id: 'vuln-005',
      type: 'Tx.Origin Authentication',
      severity: 'high',
      description: 'Usage of tx.origin for authorization is dangerous. Use msg.sender instead.',
      line: 51,
      endLine: 53,
      tool: 'slither',
      fixable: true,
      exploitProbability: 71,
      fixPreview: `require(msg.sender == owner, "Not authorized"); // Use msg.sender`,
      explanation: 'tx.origin can be manipulated via phishing attacks. Always use msg.sender.',
    },
  ],
  heatmap: [
    { line: 20, contribution: 35 },
    { line: 21, contribution: 30 },
    { line: 22, contribution: 25 },
    { line: 23, contribution: 20 },
    { line: 30, contribution: 20 },
    { line: 31, contribution: 15 },
    { line: 38, contribution: 15 },
    { line: 39, contribution: 10 },
    { line: 44, contribution: 8 },
    { line: 45, contribution: 6 },
    { line: 46, contribution: 5 },
    { line: 51, contribution: 22 },
    { line: 52, contribution: 18 },
    { line: 53, contribution: 15 },
  ],
};

export const MOCK_CONTRACT = `// SPDX-License-Identifier: MIT
pragma solidity ^0.7.6;

contract VulnerableBank {
    mapping(address => uint256) public balances;
    address public owner;
    
    constructor() {
        owner = msg.sender;
    }
    
    function deposit() public payable {
        balances[msg.sender] += msg.value;
    }
    
    // VULNERABLE: Reentrancy attack possible
    function withdraw(uint256 amount) public {
        require(balances[msg.sender] >= amount, "Insufficient balance");
        
        // BUG: External call before state update!
        (bool success, ) = msg.sender.call{value: amount}("");
        require(success, "Transfer failed");
        balances[msg.sender] -= amount; // State updated AFTER call
    }
    
    function transfer(address recipient, uint256 amount) public {
        require(balances[msg.sender] >= amount, "Insufficient balance");
        balances[msg.sender] -= amount;
        
        // BUG: Overflow possible in Solidity < 0.8
        uint256 newBalance = balances[recipient] + amount;
        balances[recipient] = newBalance;
    }
    
    function emergencyWithdraw() public {
        uint256 amount = balances[msg.sender];
        
        // BUG: Return value not checked
        recipient.call{value: amount}("");
        
        balances[msg.sender] = 0;
    }
    
    function batchTransfer(address[] memory recipients, uint256 amount) public {
        for (uint i = 0; i < recipients.length; i++) {
            balances[recipients[i]] += amount;
            // BUG: No event emission
        }
    }
    
    // BUG: tx.origin used for authentication
    function adminAction() public {
        require(tx.origin == owner, "Not authorized");
        // admin logic...
    }
    
    function getBalance() public view returns (uint256) {
        return balances[msg.sender];
    }
}`;
