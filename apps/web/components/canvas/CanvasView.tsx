"use client";

import { useMemo, useEffect, useCallback, useRef } from "react";
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  useNodesState,
  useEdgesState,
  type Edge,
  type Node,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { Canvas } from "@planet-earth/shared";
import { WidgetNode } from "./WidgetNode";
import { MapNode } from "./MapNode";
import { CanvasHud } from "./CanvasHud";

const nodeTypes = { widget: WidgetNode, map: MapNode };

interface CanvasViewProps {
  canvas: Canvas;
}

export function CanvasView({ canvas }: CanvasViewProps) {
  const counterRef = useRef(0);

  const onAddNext = useCallback((sourceId: string) => {
    counterRef.current += 1;
    const newId = `new-${Date.now()}-${counterRef.current}`;

    setNodes((curr) => {
      const source = curr.find((n) => n.id === sourceId);
      if (!source) return curr;
      const newNode: Node = {
        id: newId,
        type: "widget",
        position: { x: source.position.x + 320, y: source.position.y + 40 },
        data: {
          prefix: "Finde a",
          title: "New Step",
          badgeCount: undefined,
          href: undefined,
          onAddNext: handleAddNextRef.current,
        },
        draggable: true,
        selectable: true,
      };
      return [...curr, newNode];
    });

    setEdges((curr) => [
      ...curr,
      {
        id: `e-${sourceId}-${newId}`,
        source: sourceId,
        target: newId,
        type: "default",
        style: {
          stroke: "rgba(255,255,255,0.35)",
          strokeWidth: 1,
          strokeDasharray: "2 6",
        },
      },
    ]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAddNextRef = useRef(onAddNext);
  useEffect(() => { handleAddNextRef.current = onAddNext; }, [onAddNext]);

  const initialNodes = useMemo<Node[]>(
    () =>
      canvas.nodes.map((n) => ({
        id: n.id,
        type: n.kind,
        position: n.position,
        data: {
          prefix: n.prefix,
          title: n.title,
          badgeCount: n.badgeCount,
          href: n.href,
          mapImage: n.mapImage,
          onAddNext,
        },
        draggable: true,
        selectable: true,
      })),
    [canvas.nodes, onAddNext]
  );

  const initialEdges = useMemo<Edge[]>(
    () =>
      canvas.edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        type: "default",
        animated: false,
        style: {
          stroke: "rgba(255,255,255,0.35)",
          strokeWidth: 1,
          strokeDasharray: e.style === "dashed" ? "2 6" : undefined,
        },
      })),
    [canvas.edges]
  );

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  useEffect(() => { setNodes(initialNodes); }, [initialNodes, setNodes]);
  useEffect(() => { setEdges(initialEdges); }, [initialEdges, setEdges]);

  return (
    <div className="absolute inset-0">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        nodesDraggable
        nodesConnectable={false}
        elementsSelectable
        fitView
        fitViewOptions={{ padding: 0.2 }}
        proOptions={{ hideAttribution: true }}
        defaultEdgeOptions={{ type: "default" }}
        minZoom={0.5}
        maxZoom={1.5}
        panOnDrag
      >
        <Background variant={BackgroundVariant.Dots} gap={28} size={1} color="rgba(255,255,255,0.05)" />
      </ReactFlow>
      <CanvasHud
        deadlineAt={canvas.deadlineAt}
        budgetRemaining={canvas.budgetRemaining}
        budgetCurrency={canvas.budgetCurrency}
      />
    </div>
  );
}
