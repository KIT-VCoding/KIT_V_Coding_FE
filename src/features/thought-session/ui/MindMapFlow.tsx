import { useCallback, useEffect, useMemo } from 'react'
import dagre from 'dagre'
import type { Edge, Node, NodeProps, NodeTypes, ReactFlowInstance as RFInstance } from '@xyflow/react'
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  useEdgesState,
  useNodesState,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import type { ThoughtNodeDto, ThoughtNodeType } from '../../../shared/types/thought'

const nodeWidth = 280
const nodeHeight = 104

type ThoughtData = {
  label: string
  nodeType: ThoughtNodeType
  nodeTypeLabel?: string
}

function ThoughtNode({ data }: NodeProps<Node<ThoughtData, 'thought'>>) {
  const palette: Record<ThoughtNodeType, string> = {
    QUESTION: 'border-amber-300 bg-amber-50',
    AI_ANSWER: 'border-purple-300 bg-purple-50',
    REVISION: 'border-emerald-300 bg-emerald-50',
    INSIGHT: 'border-purple-300 bg-purple-50',
  }
  const cls = palette[data.nodeType] ?? 'border-slate-200 bg-white'
  return (
    <div
      className={`max-w-[280px] rounded-xl border px-3.5 py-2.5 text-left shadow-sm ${cls}`}
    >
      <Handle type="target" position={Position.Top} className="bg-slate-400!" />
      <p className="text-[11px] font-bold uppercase tracking-wide text-slate-600">
        {data.nodeTypeLabel ?? data.nodeType}
      </p>
      <p className="mt-1.5 line-clamp-5 text-sm leading-snug text-slate-900">{data.label}</p>
      <Handle type="source" position={Position.Bottom} className="bg-slate-400!" />
    </div>
  )
}

const nodeTypes = { thought: ThoughtNode } satisfies NodeTypes

function treeToFlow(roots: ThoughtNodeDto[]) {
  const flowNodes: Node<ThoughtData>[] = []
  const flowEdges: Edge[] = []

  function walk(node: ThoughtNodeDto, parentFlowId: string | null) {
    const id = String(node.id)
    flowNodes.push({
      id,
      type: 'thought',
      data: {
        label: node.summary || node.content || '',
        nodeType: node.nodeType,
        nodeTypeLabel: node.nodeTypeLabel,
      },
      position: { x: 0, y: 0 },
    })
    if (parentFlowId) {
      flowEdges.push({
        id: `e-${parentFlowId}-${id}`,
        source: parentFlowId,
        target: id,
        markerEnd: { type: MarkerType.ArrowClosed, color: '#94a3b8' },
        style: { stroke: '#94a3b8', strokeWidth: 1.5 },
      })
    }
    for (const c of node.children ?? []) {
      walk(c, id)
    }
  }

  for (const r of roots) {
    walk(r, null)
  }
  return { flowNodes, flowEdges }
}

function layoutWithDagre(
  flowNodes: Node<ThoughtData>[],
  flowEdges: Edge[],
  direction: 'TB' | 'LR' = 'TB',
): { nodes: Node<ThoughtData>[]; edges: Edge[] } {
  if (flowNodes.length === 0) return { nodes: [], edges: [] }

  const g = new dagre.graphlib.Graph()
  g.setDefaultEdgeLabel(() => ({}))
  g.setGraph({ rankdir: direction, ranksep: 88, nodesep: 56, marginx: 24, marginy: 24 })

  flowNodes.forEach((n) => {
    g.setNode(n.id, { width: nodeWidth, height: nodeHeight })
  })
  flowEdges.forEach((e) => {
    g.setEdge(e.source, e.target)
  })
  dagre.layout(g)

  const nodes = flowNodes.map((n) => {
    const pos = g.node(n.id) as { x: number; y: number } | undefined
    return {
      ...n,
      position: {
        x: (pos?.x ?? 0) - nodeWidth / 2,
        y: (pos?.y ?? 0) - nodeHeight / 2,
      },
    }
  })
  return { nodes, edges: flowEdges }
}

interface MindMapFlowProps {
  treeRoots?: ThoughtNodeDto[]
}

export default function MindMapFlow({ treeRoots = [] }: MindMapFlowProps) {
  const { nodes: initialNodes, edges: initialEdges } = useMemo(() => {
    const { flowNodes, flowEdges } = treeToFlow(treeRoots)
    return layoutWithDagre(flowNodes, flowEdges)
  }, [treeRoots])

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges)

  useEffect(() => {
    setNodes(initialNodes)
    setEdges(initialEdges)
  }, [initialNodes, initialEdges, setNodes, setEdges])

  const onInit = useCallback((instance: RFInstance<Node<ThoughtData>, Edge>) => {
    requestAnimationFrame(() => instance.fitView({ padding: 0.2 }))
  }, [])

  if (!treeRoots.length) {
    return (
      <div className="flex min-h-[min(40vh,360px)] items-center justify-center rounded-xl border border-dashed border-slate-200/80 bg-white px-6 py-12 text-center text-base leading-relaxed text-slate-600 dark:border-neutral-700 dark:bg-[#141414] dark:text-slate-400">
        아직 트리 노드가 없습니다. 채팅 탭에서 질문을 입력하면 마인드맵이 표시됩니다.
      </div>
    )
  }

  return (
    <div className="h-full min-h-[280px] w-full rounded-xl border border-slate-200/80 bg-white dark:border-neutral-800 dark:bg-[#141414]">
      <ReactFlow
        className="mindmap-react-flow"
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        fitView
        onInit={onInit}
        proOptions={{ hideAttribution: true }}
      >
        <Background gap={16} color="var(--mindmap-grid, #e2e8f0)" />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  )
}
