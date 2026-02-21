import { create } from 'zustand';
import { MOCK_CONTRACT } from '@/data/mockScanResult';

export interface FileNode {
  id: string;
  name: string;
  type: 'file' | 'folder';
  path: string;
  children?: FileNode[];
}

interface EditorStore {
  files: Record<string, string>;
  activeFile: string | null;
  selectedLine: number | null;
  fileTree: FileNode[];
  setCode: (path: string, code: string) => void;
  getCode: (path: string) => string;
  setActiveFile: (path: string | null) => void;
  setSelectedLine: (line: number | null) => void;
  addFile: (path: string, content?: string) => void;
  addFolder: (path: string) => void;
  removeNode: (path: string) => void;
  renameNode: (oldPath: string, newPath: string) => void;
  setFileTree: (tree: FileNode[]) => void;
}

const initialTree: FileNode[] = [
  {
    id: 'contracts',
    name: 'contracts',
    type: 'folder',
    path: 'contracts',
    children: [
      { id: 'contracts/VulnerableBank.sol', name: 'VulnerableBank.sol', type: 'file', path: 'contracts/VulnerableBank.sol' },
      { id: 'contracts/SafeBank.sol', name: 'SafeBank.sol', type: 'file', path: 'contracts/SafeBank.sol' },
    ],
  },
  {
    id: 'interfaces',
    name: 'interfaces',
    type: 'folder',
    path: 'interfaces',
    children: [
      { id: 'interfaces/IBank.sol', name: 'IBank.sol', type: 'file', path: 'interfaces/IBank.sol' },
    ],
  },
  {
    id: 'lib',
    name: 'lib',
    type: 'folder',
    path: 'lib',
    children: [
      { id: 'lib/SafeMath.sol', name: 'SafeMath.sol', type: 'file', path: 'lib/SafeMath.sol' },
    ],
  },
];

const DEFAULT_SOL = `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract NewContract {
    // Your code here
}
`;

function getAllFilePaths(nodes: FileNode[]): string[] {
  const paths: string[] = [];
  nodes.forEach((n) => {
    if (n.type === 'file') paths.push(n.path);
    if (n.children) paths.push(...getAllFilePaths(n.children));
  });
  return paths;
}

function buildInitialFiles(tree: FileNode[]): Record<string, string> {
  const files: Record<string, string> = {};
  const paths = getAllFilePaths(tree);
  paths.forEach((p) => {
    files[p] = p.includes('VulnerableBank') ? MOCK_CONTRACT : DEFAULT_SOL;
  });
  return files;
}

export const useEditorStore = create<EditorStore>((set, get) => ({
  files: buildInitialFiles(initialTree),
  activeFile: 'contracts/VulnerableBank.sol',
  selectedLine: null,
  fileTree: initialTree,

  setCode: (path, code) =>
    set((state) => ({
      files: { ...state.files, [path]: code },
    })),

  getCode: (path) => get().files[path] ?? '',

  setActiveFile: (path) => set({ activeFile: path }),

  setSelectedLine: (line) => set({ selectedLine: line }),

  addFile: (path, content = DEFAULT_SOL) =>
    set((state) => {
      const newFiles = { ...state.files, [path]: content };
      const parts = path.split('/');
      const name = parts.pop()!;
      const parentPath = parts.join('/');
      const newTree = addNodeToTree(state.fileTree, parentPath, { id: path, name, type: 'file', path });
      return { files: newFiles, fileTree: newTree, activeFile: path };
    }),

  addFolder: (path) =>
    set((state) => {
      const newTree = addFolderToTree(state.fileTree, path);
      return { fileTree: newTree };
    }),

  removeNode: (path) =>
    set((state) => {
      const newFiles = { ...state.files };
      const pathsToRemove = Object.keys(newFiles).filter(
        (p) => p === path || p.startsWith(path + '/')
      );
      pathsToRemove.forEach((p) => delete newFiles[p]);
      const newTree = removeNodeFromTree(state.fileTree, path);
      const newActive = state.activeFile === path || pathsToRemove.includes(state.activeFile!)
        ? (Object.keys(newFiles)[0] ?? null)
        : state.activeFile;
      return { files: newFiles, fileTree: newTree, activeFile: newActive };
    }),

  renameNode: (oldPath, newPath) =>
    set((state) => {
      const newFiles = { ...state.files };
      if (newFiles[oldPath] !== undefined) {
        newFiles[newPath] = newFiles[oldPath];
        delete newFiles[oldPath];
      }
      const newTree = renameNodeInTree(state.fileTree, oldPath, newPath);
      const newActive = state.activeFile === oldPath ? newPath : state.activeFile;
      return { files: newFiles, fileTree: newTree, activeFile: newActive };
    }),

  setFileTree: (tree) => set({ fileTree: tree }),
}));

function addNodeToTree(nodes: FileNode[], parentPath: string, node: FileNode): FileNode[] {
  if (!parentPath) {
    if (nodes.some((n) => n.path === node.path)) return nodes;
    return [...nodes, node];
  }
  return nodes.map((n) => {
    if (n.path === parentPath && n.type === 'folder') {
      if ((n.children || []).some((c) => c.path === node.path)) return n;
      return { ...n, children: [...(n.children || []), node] };
    }
    if (n.children) {
      return { ...n, children: addNodeToTree(n.children, parentPath, node) };
    }
    return n;
  });
}

function addFolderToTree(nodes: FileNode[], path: string): FileNode[] {
  const parts = path.split('/').filter(Boolean);
  const name = parts[parts.length - 1];
  const parentPath = parts.slice(0, -1).join('/');
  const folder: FileNode = { id: path, name, type: 'folder', path, children: [] };
  if (!parentPath) {
    return [...nodes, folder];
  }
  return addNodeToTree(nodes, parentPath, folder) as FileNode[];
}

function removeNodeFromTree(nodes: FileNode[], path: string): FileNode[] {
  return nodes
    .filter((n) => n.path !== path)
    .map((n) => {
      if (n.children) {
        return { ...n, children: removeNodeFromTree(n.children, path) };
      }
      return n;
    });
}

function renameNodeInTree(nodes: FileNode[], oldPath: string, newPath: string): FileNode[] {
  const parts = newPath.split('/');
  const newName = parts[parts.length - 1];
  return nodes.map((n) => {
    if (n.path === oldPath) {
      return { ...n, id: newPath, name: newName, path: newPath };
    }
    if (n.children) {
      return { ...n, children: renameNodeInTree(n.children, oldPath, newPath) };
    }
    return n;
  });
}
