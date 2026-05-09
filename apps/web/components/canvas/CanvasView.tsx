"use client";

import { useEffect, useCallback, useState, useMemo } from "react";
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  BackgroundVariant,
  useReactFlow,
  type OnSelectionChangeParams,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { Canvas } from "@planet-earth/shared";
import type { NodeAgent } from "@planet-earth/shared";
import { useMissionCanvasStore } from "@/lib/mission-canvas-store";
import { useAgentStore } from "@/lib/agent-store";
import { WidgetNode } from "./WidgetNode";
import { MapNode } from "./MapNode";
import { StickyNode } from "./StickyNode";
import { TextNode } from "./TextNode";
import { MediaNode } from "./MediaNode";
import { FolderNode } from "./FolderNode";
import { NodeContextMenu } from "./NodeContextMenu";
import { CanvasChatDock } from "./CanvasChatDock";
import { CanvasToolbar } from "./CanvasToolbar";
import { AgentResultsPanel } from "./AgentResultsPanel";
import { ResultSelector } from "./ResultSelector";

const nodeTypes = {
  widget: WidgetNode,
  map: MapNode,
  sticky: StickyNode,
  text: TextNode,
  media: MediaNode,
  folder: FolderNode,
};

interface CanvasViewProps {
  canvas: Canvas;
}

export function CanvasView(props: CanvasViewProps) {
  return (
    <ReactFlowProvider>
      <CanvasViewInner {...props} />
    </ReactFlowProvider>
  );
}

function CanvasViewInner({ canvas }: CanvasViewProps) {
  const {
    nodes,
    edges,
    onNodesChange,
    onEdgesChange,
    initFromCanvas,
    setSelectedNodeIds,
    selectedNodeIds,
    removeNode,
    openContextMenu,
    closeContextMenu,
    contextMenu,
    pushCanvas,
    setNodeAgentStatus,
    setNodeAgentConversation,
    addNodeAgentResults,
    setResultDecision,
    getAllResults,
    missionObjective,
  } = useMissionCanvasStore();

  const startRun = useAgentStore((s) => s.startRun);

  // Panel/selector state
  const [resultsPanelNodeId, setResultsPanelNodeId] = useState<string | null>(null);
  const [selectorOpen, setSelectorOpen] = useState(false);
  const [selectorNodeId, setSelectorNodeId] = useState<string | null>(null);

  const reactFlow = useReactFlow();

  // Initialize nodes/edges from the canvas prop on mount
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { initFromCanvas(canvas); }, [canvas.id]);

  // Delete selected nodes on Backspace / Delete key
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Backspace" || e.key === "Delete") {
        // Don't delete if user is typing in an input/textarea
        const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
        if (tag === "input" || tag === "textarea") return;

        if (selectedNodeIds.length > 0) {
          e.preventDefault();
          // Remove all selected nodes
          const ids = [...selectedNodeIds];
          ids.forEach((id) => removeNode(id));
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedNodeIds, removeNode]);

  // Selection tracking
  const onSelectionChange = useCallback(
    ({ nodes: selectedNodes }: OnSelectionChangeParams) => {
      setSelectedNodeIds(selectedNodes.map((n) => n.id));
    },
    [setSelectedNodeIds],
  );

  // Right-click context menu
  const onNodeContextMenu = useCallback(
    (event: React.MouseEvent, node: { id: string }) => {
      event.preventDefault();
      openContextMenu(node.id, event.clientX, event.clientY);
    },
    [openContextMenu],
  );

  // Close context menu on pane click
  const onPaneClick = useCallback(() => {
    closeContextMenu();
  }, [closeContextMenu]);

  // Double-click folders to navigate into them
  const onNodeDoubleClick = useCallback(
    (_event: React.MouseEvent, node: { id: string; data: Record<string, unknown> }) => {
      if (node.data.childCanvasId) {
        pushCanvas(
          node.data.childCanvasId as string,
          (node.data.title as string) ?? "Folder",
        );
      }
    },
    [pushCanvas],
  );

  // Run agent for a node
  const handleRunAgent = useCallback((nodeId: string) => {
    const node = nodes.find((n) => n.id === nodeId);
    if (!node) return;

    const agent = node.data.agent as NodeAgent | undefined;
    if (!agent) return;

    startRun({
      nodeId,
      systemPrompt: agent.systemPrompt,
      taskPrompt: `Execute this task: ${(node.data.title as string) ?? "Untitled"}${node.data.description ? `. Details: ${node.data.description}` : ""}`,
      model: agent.model,
      missionContext: missionObjective,
      conversationId: agent.conversationId,
      sessionId: agent.sessionId,
      onResult: (results) => addNodeAgentResults(nodeId, results),
      onStatusChange: (status) => setNodeAgentStatus(nodeId, status),
      onConversation: (convId, sessId) => setNodeAgentConversation(nodeId, convId, sessId),
    });
  }, [nodes, startRun, addNodeAgentResults, setNodeAgentStatus, setNodeAgentConversation, missionObjective]);

  // View results for a node
  const handleViewResults = useCallback((nodeId: string) => {
    setResultsPanelNodeId(nodeId);
  }, []);

  // Open selector for a specific node or all nodes
  const handleOpenSelector = useCallback((nodeId?: string) => {
    setSelectorNodeId(nodeId ?? null);
    setSelectorOpen(true);
  }, []);

  // Inject agent callbacks into node data so WidgetNode can call them
  const nodesWithCallbacks = useMemo(() =>
    nodes.map((n) => ({
      ...n,
      data: {
        ...n.data,
        onRunAgent: handleRunAgent,
        onViewResults: handleViewResults,
      },
    })),
    [nodes, handleRunAgent, handleViewResults],
  );

  return (
    <div className="absolute inset-0">
      <ReactFlow
        nodes={nodesWithCallbacks}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onSelectionChange={onSelectionChange}
        onNodeContextMenu={onNodeContextMenu}
        onNodeDoubleClick={onNodeDoubleClick}
        onPaneClick={onPaneClick}
        nodeTypes={nodeTypes}
        nodesDraggable
        nodesConnectable={false}
        elementsSelectable
        selectNodesOnDrag={false}
        panOnDrag
        panOnScroll={false}
        zoomOnScroll
        zoomOnPinch
        selectionOnDrag={false}
        selectionKeyCode="Shift"
        deleteKeyCode={["Backspace", "Delete"]}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        proOptions={{ hideAttribution: true }}
        defaultEdgeOptions={{ type: "default" }}
        minZoom={0.1}
        maxZoom={2}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={28}
          size={1}
          color="rgba(255,255,255,0.05)"
        />
      </ReactFlow>

      {/* Context menu */}
      {contextMenu && <NodeContextMenu />}

      <CanvasToolbar />
      <CanvasChatDock />

      {/* Agent results panel */}
      {resultsPanelNodeId && (
        <AgentResultsPanel
          nodeId={resultsPanelNodeId}
          onClose={() => setResultsPanelNodeId(null)}
          onOpenSelector={(id) => {
            setResultsPanelNodeId(null);
            handleOpenSelector(id);
          }}
        />
      )}

      {/* Tinder-style result selector */}
      {selectorOpen && (
        <ResultSelector
          items={
            selectorNodeId
              ? nodes
                  .filter((n) => n.id === selectorNodeId && n.data.agent)
                  .flatMap((n) =>
                    ((n.data.agent as NodeAgent).results ?? []).map((r) => ({
                      nodeId: n.id,
                      nodeTitle: (n.data.title as string) ?? "Untitled",
                      result: r,
                    })),
                  )
              : getAllResults()
          }
          onDecision={setResultDecision}
          onClose={() => {
            setSelectorOpen(false);
            setSelectorNodeId(null);
          }}
        />
      )}
    </div>
  );
}
