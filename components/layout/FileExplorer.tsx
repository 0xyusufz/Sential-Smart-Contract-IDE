'use client';

import { useState } from 'react';
import { FileCode, Folder, Plus, ChevronRight, ChevronDown, MoreVertical } from 'lucide-react';
import { useEditorStore, type FileNode } from '@/store/editorStore';

function TreeNode({
  node,
  level,
  activeFile,
  onSelect,
  onAddSibling,
  onAddChild,
  onDelete,
}: {
  node: FileNode;
  level: number;
  activeFile: string | null;
  onSelect: (path: string) => void;
  onAddSibling: (parentPath: string) => void;
  onAddChild: (parentPath: string) => void;
  onDelete: (path: string) => void;
}) {
  const [expanded, setExpanded] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [adding, setAdding] = useState<'file' | 'folder' | null>(null);
  const [newName, setNewName] = useState('');

  const isActive = activeFile === node.path;
  const hasChildren = node.type === 'folder' && node.children && node.children.length > 0;

  const handleAdd = (type: 'file' | 'folder') => {
    if (!newName.trim()) {
      setAdding(null);
      setNewName('');
      return;
    }
    const basePath = node.type === 'folder' ? node.path : node.path.split('/').slice(0, -1).join('/');
    const fullPath = basePath ? `${basePath}/${newName}` : newName;
    if (type === 'file' && !fullPath.endsWith('.sol')) {
      setNewName(newName + '.sol');
      return;
    }
    const finalPath = type === 'folder' ? fullPath : (fullPath.endsWith('.sol') ? fullPath : fullPath + '.sol');
    if (type === 'file') {
      useEditorStore.getState().addFile(finalPath);
    } else {
      useEditorStore.getState().addFolder(finalPath);
    }
    setAdding(null);
    setNewName('');
    setMenuOpen(false);
  };

  return (
    <div className="mb-0.5">
      <div
        className={`flex items-center gap-1 px-2 py-1.5 rounded group ${
          isActive ? 'bg-sential-purple/20 border-l-2 border-sential-purple' : 'hover:bg-[#1A1A1A] border-l-2 border-transparent'
        }`}
        style={{ paddingLeft: `${level * 12 + 8}px` }}
      >
        {node.type === 'folder' && (
          <button
            onClick={() => setExpanded(!expanded)}
            className="p-0.5 hover:bg-white/10 rounded"
          >
            {expanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
          </button>
        )}
        {node.type === 'file' && <span className="w-4" />}
        <button
          onClick={() => (node.type === 'file' ? onSelect(node.path) : setExpanded(!expanded))}
          className="flex-1 flex items-center gap-1.5 text-left min-w-0"
        >
          {node.type === 'folder' ? (
            <Folder className="w-4 h-4 text-gray-500 flex-shrink-0" />
          ) : (
            <FileCode className="w-4 h-4 text-gray-500 flex-shrink-0" />
          )}
          <span className="truncate text-sm">{node.name}</span>
        </button>
        <div className="relative flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="p-0.5 hover:bg-white/10 rounded"
          >
            <MoreVertical className="w-3 h-3 text-gray-500" />
          </button>
          {menuOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
              <div className="absolute right-0 top-full mt-1 py-1 bg-sential-surface border border-sential-border rounded shadow-lg z-20 min-w-[140px]">
                <button
                  onClick={() => {
                    setAdding('file');
                    setMenuOpen(false);
                  }}
                  className="w-full px-3 py-1.5 text-left text-sm hover:bg-white/5 flex items-center gap-2"
                >
                  <Plus className="w-3 h-3" /> New File
                </button>
                <button
                  onClick={() => {
                    setAdding('folder');
                    setMenuOpen(false);
                  }}
                  className="w-full px-3 py-1.5 text-left text-sm hover:bg-white/5 flex items-center gap-2"
                >
                  <Plus className="w-3 h-3" /> New Folder
                </button>
                <button
                  onClick={() => {
                    onDelete(node.path);
                    setMenuOpen(false);
                  }}
                  className="w-full px-3 py-1.5 text-left text-sm hover:bg-red-500/20 text-red-400 flex items-center gap-2"
                >
                  Delete
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {adding && (
        <div className="ml-4 mt-1 flex items-center gap-2" style={{ paddingLeft: `${level * 12 + 8}px` }}>
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAdd(adding);
              if (e.key === 'Escape') setAdding(null);
            }}
            placeholder={adding === 'file' ? 'filename.sol' : 'folder name'}
            className="flex-1 bg-[#0A0A0A] border border-sential-border rounded px-2 py-1 text-xs text-white"
            autoFocus
          />
          <button
            onClick={() => handleAdd(adding)}
            className="px-2 py-1 bg-sential-purple rounded text-xs"
          >
            Add
          </button>
        </div>
      )}

      {node.type === 'folder' && expanded && node.children && (
        <div className="mt-0">
          {node.children.map((child) => (
            <TreeNode
              key={child.id}
              node={child}
              level={level + 1}
              activeFile={activeFile}
              onSelect={onSelect}
              onAddSibling={onAddSibling}
              onAddChild={onAddChild}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function FileExplorer() {
  const { fileTree, activeFile, setActiveFile, removeNode, addFile, addFolder } = useEditorStore();
  const [rootAdding, setRootAdding] = useState<'file' | 'folder' | null>(null);
  const [rootNewName, setRootNewName] = useState('');

  const handleRootAdd = () => {
    if (!rootNewName.trim()) {
      setRootAdding(null);
      setRootNewName('');
      return;
    }
    const path = rootNewName.endsWith('.sol') || rootNewName.includes('.') ? rootNewName : rootNewName;
    if (rootAdding === 'file') {
      addFile(path.endsWith('.sol') ? path : path + '.sol');
    } else {
      addFolder(path);
    }
    setRootAdding(null);
    setRootNewName('');
  };

  return (
    <div
      className="w-[220px] h-full overflow-y-auto border-r border-sential-border flex flex-col"
      style={{ backgroundColor: '#0D0D0D' }}
    >
      <div className="p-2 border-b border-sential-border flex items-center justify-between">
        <span className="text-xs font-medium text-gray-500 uppercase">Explorer</span>
        <div className="flex gap-1">
          <button
            onClick={() => setRootAdding('file')}
            className="p-1 hover:bg-white/10 rounded text-gray-400"
            title="New File"
          >
            <FileCode className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setRootAdding('folder')}
            className="p-1 hover:bg-white/10 rounded text-gray-400"
            title="New Folder"
          >
            <Folder className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {rootAdding && (
        <div className="p-2 flex items-center gap-2 border-b border-sential-border">
          <input
            type="text"
            value={rootNewName}
            onChange={(e) => setRootNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleRootAdd();
              if (e.key === 'Escape') setRootAdding(null);
            }}
            placeholder={rootAdding === 'file' ? 'file.sol' : 'folder'}
            className="flex-1 bg-[#0A0A0A] border border-sential-border rounded px-2 py-1 text-xs"
            autoFocus
          />
          <button onClick={handleRootAdd} className="px-2 py-1 bg-sential-purple rounded text-xs">
            Add
          </button>
        </div>
      )}

      <div className="p-2 flex-1 overflow-y-auto">
        {fileTree.map((node) => (
          <TreeNode
            key={node.id}
            node={node}
            level={0}
            activeFile={activeFile}
            onSelect={setActiveFile}
            onAddSibling={() => {}}
            onAddChild={() => {}}
            onDelete={removeNode}
          />
        ))}
      </div>
    </div>
  );
}
