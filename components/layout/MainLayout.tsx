'use client';

import Navbar from './Navbar';
import FileExplorer from './FileExplorer';
import BottomPanel from './BottomPanel';
import RightPanel from '@/components/panels/RightPanel';
import CodeEditor from '@/components/editor/CodeEditor';

export default function MainLayout() {
  return (
    <div className="h-screen flex flex-col overflow-hidden">
      {/* Row 1: Navbar */}
      <div className="flex-shrink-0 h-[52px]">
        <Navbar />
      </div>

      {/* Row 2: Main content */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <FileExplorer />
        <div className="flex-1 min-w-0 overflow-hidden">
          <CodeEditor />
        </div>
        <RightPanel />
      </div>

      {/* Row 3: Bottom panel */}
      <div className="flex-shrink-0">
        <BottomPanel />
      </div>
    </div>
  );
}
