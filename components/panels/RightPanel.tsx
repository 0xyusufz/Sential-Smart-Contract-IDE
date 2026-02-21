'use client';

import { Panel, Group, Separator } from 'react-resizable-panels';
import RiskPanel from './RiskPanel';
import AgentPanel from './AgentPanel';

export default function RightPanel() {
  return (
    <div
      className="w-[340px] h-full flex flex-col border-l border-sential-border overflow-hidden"
      style={{ backgroundColor: '#0D0D0D' }}
    >
      <Group orientation="vertical">
        <Panel defaultSize={60} minSize={30}>
          <div className="h-full overflow-hidden">
            <RiskPanel />
          </div>
        </Panel>
        <Separator className="h-1 bg-sential-border hover:bg-gray-600 transition-colors data-[resize-handle-active]:bg-sential-purple" />
        <Panel defaultSize={40} minSize={20}>
          <div className="h-full overflow-hidden min-h-[200px]">
            <AgentPanel />
          </div>
        </Panel>
      </Group>
    </div>
  );
}
