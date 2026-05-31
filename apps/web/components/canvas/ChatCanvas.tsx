"use client";

import { useCallback, useEffect } from "react";
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  useReactFlow,
  type NodeChange,
  applyNodeChanges,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import { PromptNode } from "./PromptNode";
import { ArtifactNode } from "./ArtifactNode";
import { useCanvasChatStore } from "@/lib/canvas-chat-store";

const nodeTypes = {
  prompt: PromptNode,
  artifact: ArtifactNode,
};

export default function ChatCanvas() {
  const { nodes, edges } = useCanvasChatStore();
  const reactFlowInstance = useReactFlow();

  const onNodesChange = useCallback(
    (changes: NodeChange[]) => {
      // Let React Flow handle selection/dimensions, and forward position to store
      useCanvasChatStore.setState((s) => ({
        nodes: applyNodeChanges(changes, s.nodes),
      }));
    },
    [],
  );

  // Auto-fit when new nodes are added
  useEffect(() => {
    if (nodes.length > 0) {
      const timer = setTimeout(() => {
        reactFlowInstance.fitView({ padding: 0.3, duration: 300 });
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [nodes.length, reactFlowInstance]);

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      onNodesChange={onNodesChange}
      nodesDraggable
      nodesConnectable={false}
      elementsSelectable
      fitView
      fitViewOptions={{ padding: 0.3 }}
      minZoom={0.2}
      maxZoom={2}
      panOnDrag
      defaultEdgeOptions={{ type: "default" }}
      proOptions={{ hideAttribution: true }}
      className="!bg-transparent"
    >
      <Background
        variant={BackgroundVariant.Dots}
        gap={28}
        size={1}
        color="rgba(255,255,255,0.04)"
      />
    </ReactFlow>
  );
}
