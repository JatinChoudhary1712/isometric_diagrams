import { useRef, useState, type PointerEvent } from 'react'
import {
  WorkflowCanvas,
  Zone,
  Node,
  Connect,
  DnsRecords,
  TlsCertificate,
  LoadBalancer,
  AccessControl,
  SecretsManager,
  RateLimiting,
  ApiGateway,
  ContainerCluster,
  ContainerRegistry,
  ServerTower,
  Cache,
  Database,
  MessageQueue,
  DataWarehouse,
  Monitoring,
  ModelRouter,
  Retrieval,
  ContextWindow,
  TokenUsage,
  IncidentAlert,
  Reasoning,
  GpuNode,
  GPU,
  FineTuning,
  Evaluation,
  HumanInTheLoop
} from './workflow'

const STAGES = [
  'Edge & TLS Ingress',
  'Security & API Gateway',
  'Compute & Cache Layer',
  'Database & Async Streaming',
  'AI Routing & RAG',
  'Context, Metering & Reasoning',
  'GPU Inference & Fine-Tuning',
  'Evaluation, HITL & Operations'
] as const

export interface SystemArchitectureProps {
  theme: 'light' | 'dark'
  paused: boolean
}

export default function SystemArchitecture({ theme, paused }: SystemArchitectureProps) {
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [sequential, setSequential] = useState(true)
  const [activeStep, setActiveStep] = useState(0)
  const dragging = useRef<{ x: number; y: number; px: number; py: number } | null>(null)

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    dragging.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return
    setPan({
      x: dragging.current.px + (e.clientX - dragging.current.x),
      y: dragging.current.py + (e.clientY - dragging.current.y)
    })
  }

  const onPointerUp = () => {
    dragging.current = null
  }

  const resetView = () => {
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }

  return (
    <section className="workflow-shell" aria-label="Unified 27-diagram architectural blueprint">
      <div className="workflow-toolbar">
        <div className="arch-title-group">
          <strong>AI Cloud Architecture Blueprint</strong>
          {sequential && (
            <span className="stage-pill">
              <span className="stage-dot" />
              Stage {activeStep + 1}/{STAGES.length}: {STAGES[activeStep]}
            </span>
          )}
        </div>
        <div className="arch-controls">
          <div className="workflow-presets" role="group" aria-label="Animation mode">
            <button
              type="button"
              className="preset-btn"
              aria-pressed={sequential}
              onClick={() => setSequential(true)}
            >
              Sequential Flow
            </button>
            <button
              type="button"
              className="preset-btn"
              aria-pressed={!sequential}
              onClick={() => setSequential(false)}
            >
              All Live
            </button>
          </div>
          <div className="zoom-group" role="group" aria-label="Zoom controls">
            <button type="button" className="preset-btn" onClick={() => setZoom(z => Math.max(0.6, +(z - 0.15).toFixed(2)))}>−</button>
            <button type="button" className="preset-btn" onClick={resetView}>{Math.round(zoom * 100)}%</button>
            <button type="button" className="preset-btn" onClick={() => setZoom(z => Math.min(2.4, +(z + 0.15).toFixed(2)))}>+</button>
          </div>
        </div>
      </div>

      <div
        className="arch-viewport"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div
          className="arch-canvas-transform"
          style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
        >
          <WorkflowCanvas
            theme={theme}
            paused={paused}
            sequential={sequential}
            totalSteps={STAGES.length}
            stepDurationMs={1900}
            onStepChange={setActiveStep}
            padding={120}
          >
            {/* ==================== 4 ARCHITECTURAL ZONES ==================== */}
            <Zone id="z-net" title="Network & Security" gx0={0} gy0={4} gx1={2} gy1={6} tint="blue" />
            <Zone id="z-infra" title="Infrastructure & Data" gx0={4} gy0={4} gx1={6} gy1={6} tint="slate" />
            <Zone id="z-ai" title="AI & Inference" gx0={4} gy0={0} gx1={6} gy1={2} tint="green" />
            <Zone id="z-ops" title="Evaluation & Operations" gx0={0} gy0={0} gx1={2} gy1={2} tint="amber" />

            {/* ==================== ZONE 1: NETWORK & SECURITY (gx 0..2, gy 4..6) ==================== */}
            <Node id="dns" gx={0} gy={6} step={0} label="DNS"><DnsRecords /></Node>
            <Node id="tls" gx={1} gy={6} step={0} label="TLS"><TlsCertificate /></Node>
            <Node id="lb" gx={2} gy={6} step={0} label="Load Balancer"><LoadBalancer /></Node>
            <Node id="secrets" gx={0} gy={5} step={1} label="Secrets"><SecretsManager /></Node>
            <Node id="access" gx={1} gy={5} step={1} label="Access Control"><AccessControl /></Node>
            <Node id="rate" gx={2} gy={5} step={1} label="Rate Limiting"><RateLimiting /></Node>
            <Node id="api" gx={2} gy={4} step={1} label="API Gateway"><ApiGateway /></Node>

            {/* ==================== ZONE 2: INFRASTRUCTURE & DATA (gx 4..6, gy 4..6) ==================== */}
            <Node id="cache" gx={4} gy={6} step={2} label="Cache"><Cache /></Node>
            <Node id="db" gx={5} gy={6} step={3} label="Database"><Database /></Node>
            <Node id="warehouse" gx={6} gy={6} step={3} label="Data Warehouse"><DataWarehouse /></Node>
            <Node id="cluster" gx={4} gy={5} step={2} label="Container Cluster"><ContainerCluster /></Node>
            <Node id="queue" gx={5} gy={5} step={3} label="Message Queue"><MessageQueue /></Node>
            <Node id="registry" gx={4} gy={4} step={2} label="Registry"><ContainerRegistry /></Node>
            <Node id="tower" gx={5} gy={4} step={2} label="Server Tower"><ServerTower /></Node>

            {/* ==================== ZONE 3: AI & INFERENCE (gx 4..6, gy 0..2) ==================== */}
            <Node id="router" gx={4} gy={2} step={4} label="Model Router"><ModelRouter /></Node>
            <Node id="retrieval" gx={5} gy={2} step={4} label="Retrieval"><Retrieval /></Node>
            <Node id="context" gx={6} gy={2} step={5} label="Context Window"><ContextWindow /></Node>
            <Node id="tokens" gx={4} gy={1} step={5} label="Token Usage"><TokenUsage /></Node>
            <Node id="reasoning" gx={5} gy={1} step={5} label="Reasoning"><Reasoning /></Node>
            <Node id="gpunode" gx={6} gy={1} step={6} label="GPU Node"><GpuNode /></Node>
            <Node id="gpu" gx={6} gy={0} step={6} label="GPU Cluster"><GPU /></Node>

            {/* ==================== ZONE 4: EVALUATION & OPERATIONS (gx 0..2, gy 0..2) ==================== */}
            <Node id="finetuning" gx={2} gy={2} step={6} label="Fine-Tuning"><FineTuning /></Node>
            <Node id="eval" gx={1} gy={2} step={7} label="Evaluation"><Evaluation /></Node>
            <Node id="hitl" gx={0} gy={2} step={7} label="Human in the Loop"><HumanInTheLoop /></Node>
            <Node id="monitoring" gx={2} gy={1} step={7} label="Monitoring"><Monitoring /></Node>
            <Node id="alert-red" gx={1} gy={1} step={7} label="Incident Alert"><IncidentAlert variant="red" /></Node>
            <Node id="alert-green" gx={0} gy={1} step={7} label="System Healthy"><IncidentAlert variant="green" /></Node>

            {/* ==================== SEMANTIC CONNECTORS (Hover for edge labels) ==================== */}
            {/* Stage 0: Edge & TLS Ingress */}
            <Connect from="dns" to="tls" variant="request" step={0} label="DNS resolve" />
            <Connect from="tls" to="lb" variant="active" step={0} label="TLS handshake" />

            {/* Stage 1: Security & API Gateway */}
            <Connect from="secrets" to="access" variant="background" step={1} label="key rotation" />
            <Connect from="access" to="rate" variant="request" step={1} label="auth token" />
            <Connect from="lb" to="rate" variant="request" step={1} label="ingress" />
            <Connect from="rate" to="api" variant="active" step={1} label="verified" />

            {/* Stage 2: Compute & Cache (routed cleanly through the gx=3 aisle) */}
            <Connect from="api" to="cache" variant="request" step={2} label="cache lookup"
              fromPort="east" toPort="west" via={[{ gx: 3, gy: 4 }, { gx: 3, gy: 6 }]} />
            <Connect from="api" to="cluster" variant="active" step={2} label="dispatch"
              fromPort="east" toPort="west" via={[{ gx: 3, gy: 4 }, { gx: 3, gy: 5 }]} />
            <Connect from="tower" to="registry" variant="normal" step={2} label="host" />
            <Connect from="registry" to="cluster" variant="background" step={2} label="pull image" />

            {/* Stage 3: Database & Async Event Streaming */}
            <Connect from="cache" to="db" variant="request" step={3} label="cache miss" />
            <Connect from="cluster" to="queue" variant="background" step={3} label="publish event" />
            <Connect from="db" to="queue" variant="background" step={3} label="CDC stream" />
            <Connect from="queue" to="warehouse" variant="active" step={3} label="ETL pipeline" />

            {/* Stage 4: AI Routing & RAG (routed cleanly through the gy=3 aisle) */}
            <Connect from="api" to="router" variant="active" step={4} label="AI prompt"
              fromPort="south" toPort="north" via={[{ gx: 2, gy: 3 }, { gx: 4, gy: 3 }]} />
            <Connect from="db" to="retrieval" variant="request" step={4} label="vector search"
              fromPort="south" toPort="north" via={[{ gx: 5, gy: 3 }]} />
            <Connect from="router" to="retrieval" variant="active" step={4} label="RAG query" />

            {/* Stage 5: Context Window, Metering & Reasoning */}
            <Connect from="retrieval" to="context" variant="active" step={5} label="ranked chunks" />
            <Connect from="router" to="tokens" variant="background" step={5} label="token meter" />
            <Connect from="context" to="reasoning" variant="active" step={5} label="prompt context" />

            {/* Stage 6: GPU Inference & Fine-Tuning */}
            <Connect from="reasoning" to="gpunode" variant="active" step={6} label="inference" />
            <Connect from="gpu" to="gpunode" variant="active" step={6} label="tensor compute" />
            <Connect from="gpu" to="finetuning" variant="background" step={6} label="fine-tune"
              fromPort="west" toPort="south" via={[{ gx: 3, gy: 0 }, { gx: 3, gy: 2 }]} />

            {/* Stage 7: Evaluation, Human-in-the-Loop & Operations */}
            <Connect from="finetuning" to="eval" variant="active" step={7} label="benchmark" />
            <Connect from="eval" to="hitl" variant="request" step={7} label="human review" />
            <Connect from="tokens" to="monitoring" variant="background" step={7} label="telemetry"
              fromPort="west" toPort="east" via={[{ gx: 3, gy: 1 }]} />
            <Connect from="monitoring" to="alert-red" variant="alert" step={7} label="incident" />
            <Connect from="hitl" to="alert-green" variant="active" step={7} label="all clear" />
          </WorkflowCanvas>
        </div>
      </div>

      {/* Connector Design System Legend */}
      <div className="arch-legend" aria-label="Connector legend">
        <span className="legend-item"><i className="leg-line leg-normal" /> Normal</span>
        <span className="legend-item"><i className="leg-line leg-active" /> Active processing</span>
        <span className="legend-item"><i className="leg-line leg-request" /> Request / response</span>
        <span className="legend-item"><i className="leg-line leg-background" /> Background task</span>
        <span className="legend-item"><i className="leg-line leg-alert" /> Error / alert</span>
        <span className="legend-tip">Hover any connector to inspect label · Drag to pan</span>
      </div>
    </section>
  )
}
