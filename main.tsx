import { useEffect, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import ServerTower, { useReducedMotionPreference } from './ServerTower'
import GPU from './GPU'
import GpuNode from './GpuNode'
import ContainerCluster from './ContainerCluster'
import MessageQueue from './MessageQueue'
import Database from './Database'
import Cache from './Cache'
import LoadBalancer from './LoadBalancer'
import DnsRecords from './DnsRecords'
import ApiGateway from './ApiGateway'
import TlsCertificate from './TlsCertificate'
import Monitoring from './Monitoring'
import AccessControl from './AccessControl'
import ContainerRegistry from './ContainerRegistry'
import RateLimiting from './RateLimiting'
import Evaluation from './Evaluation'
import Retrieval from './Retrieval'
import DataWarehouse from './DataWarehouse'
import SecretsManager from './SecretsManager'
import IncidentAlert from './IncidentAlert'
import FineTuning from './FineTuning'
import ModelRouter from './ModelRouter'
import ContextWindow from './ContextWindow'
import TokenUsage from './TokenUsage'
import Reasoning from './Reasoning'
import HumanInTheLoop from './HumanInTheLoop'
import TextGeneration from './TextGeneration'
import ImageGeneration from './ImageGeneration'
import CodeAssistant from './CodeAssistant'
import Translation from './Translation'
import SystemArchitecture from './SystemArchitecture'
import './demo.css'

type DiagramTheme = 'light' | 'dark'

type DiagramEntry = {
  id: string
  title: string
  tag: string
  render: (theme: DiagramTheme, paused: boolean) => ReactNode
}

const DIAGRAMS: DiagramEntry[] = [
  { id: 'server-tower', title: 'Server Tower', tag: '<ServerTower />', render: (theme, paused) => <ServerTower theme={theme} paused={paused}/> },
  { id: 'gpu', title: 'GPU', tag: '<GPU />', render: (theme, paused) => <GPU theme={theme} paused={paused}/> },
  { id: 'gpu-node', title: 'GPU Node', tag: '<GpuNode />', render: (theme, paused) => <GpuNode theme={theme} paused={paused}/> },
  { id: 'container-cluster', title: 'Container Cluster', tag: '<ContainerCluster />', render: (theme, paused) => <ContainerCluster theme={theme} paused={paused}/> },
  { id: 'message-queue', title: 'Message Queue', tag: '<MessageQueue />', render: (theme, paused) => <MessageQueue theme={theme} paused={paused}/> },
  { id: 'database', title: 'Database', tag: '<Database />', render: (theme, paused) => <Database theme={theme} paused={paused}/> },
  { id: 'cache', title: 'Cache', tag: '<Cache />', render: (theme, paused) => <Cache theme={theme} paused={paused}/> },
  { id: 'load-balancer', title: 'Load Balancer', tag: '<LoadBalancer />', render: (theme, paused) => <LoadBalancer theme={theme} paused={paused}/> },
  { id: 'dns-records', title: 'DNS Records', tag: '<DnsRecords />', render: (theme, paused) => <DnsRecords theme={theme} paused={paused}/> },
  { id: 'api-gateway', title: 'API Gateway', tag: '<ApiGateway />', render: (theme, paused) => <ApiGateway theme={theme} paused={paused}/> },
  { id: 'tls-certificate', title: 'TLS Certificate', tag: '<TlsCertificate />', render: (theme, paused) => <TlsCertificate theme={theme} paused={paused}/> },
  { id: 'monitoring', title: 'Monitoring', tag: '<Monitoring />', render: (theme, paused) => <Monitoring theme={theme} paused={paused}/> },
  { id: 'access-control', title: 'Access Control', tag: '<AccessControl />', render: (theme, paused) => <AccessControl theme={theme} paused={paused}/> },
  { id: 'container-registry', title: 'Container Registry', tag: '<ContainerRegistry />', render: (theme, paused) => <ContainerRegistry theme={theme} paused={paused}/> },
  { id: 'rate-limiting', title: 'Rate Limiting', tag: '<RateLimiting />', render: (theme, paused) => <RateLimiting theme={theme} paused={paused}/> },
  { id: 'evaluation', title: 'Evaluation', tag: '<Evaluation />', render: (theme, paused) => <Evaluation theme={theme} paused={paused}/> },
  { id: 'retrieval', title: 'Retrieval', tag: '<Retrieval />', render: (theme, paused) => <Retrieval theme={theme} paused={paused}/> },
  { id: 'data-warehouse', title: 'Data Warehouse', tag: '<DataWarehouse />', render: (theme, paused) => <DataWarehouse theme={theme} paused={paused}/> },
  { id: 'secrets-manager', title: 'Secrets Manager', tag: '<SecretsManager />', render: (theme, paused) => <SecretsManager theme={theme} paused={paused}/> },
  { id: 'incident-alert-red', title: 'Incident Alert (Red)', tag: '<IncidentAlert variant="red" />', render: (theme, paused) => <IncidentAlert theme={theme} variant="red" paused={paused}/> },
  { id: 'incident-alert-green', title: 'Incident Alert (Green)', tag: '<IncidentAlert variant="green" />', render: (theme, paused) => <IncidentAlert theme={theme} variant="green" paused={paused}/> },
  { id: 'fine-tuning', title: 'Fine-Tuning', tag: '<FineTuning />', render: (theme, paused) => <FineTuning theme={theme} paused={paused}/> },
  { id: 'model-router', title: 'Model Router', tag: '<ModelRouter />', render: (theme, paused) => <ModelRouter theme={theme} paused={paused}/> },
  { id: 'context-window', title: 'Context Window', tag: '<ContextWindow />', render: (theme, paused) => <ContextWindow theme={theme} paused={paused}/> },
  { id: 'token-usage', title: 'Token Usage', tag: '<TokenUsage />', render: (theme, paused) => <TokenUsage theme={theme} paused={paused}/> },
  { id: 'reasoning', title: 'Reasoning', tag: '<Reasoning />', render: (theme, paused) => <Reasoning theme={theme} paused={paused}/> },
  { id: 'human-in-the-loop', title: 'Human in the Loop', tag: '<HumanInTheLoop />', render: (theme, paused) => <HumanInTheLoop theme={theme} paused={paused}/> },
  { id: 'text-generation', title: 'Text Generation', tag: '<TextGeneration />', render: (theme, paused) => <TextGeneration theme={theme} paused={paused}/> },
  { id: 'image-generation', title: 'Image Generation', tag: '<ImageGeneration />', render: (theme, paused) => <ImageGeneration theme={theme} paused={paused}/> },
  { id: 'code-assistant', title: 'Code Assistant', tag: '<CodeAssistant />', render: (theme, paused) => <CodeAssistant theme={theme} paused={paused}/> },
  { id: 'translation', title: 'Translation', tag: '<Translation />', render: (theme, paused) => <Translation theme={theme} paused={paused}/> }
]

function Demo() {
  const [dark, setDark] = useState(false)
  const [paused, setPaused] = useState(false)
  const [mode, setMode] = useState<'gallery' | 'architecture'>('architecture')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const reduced = useReducedMotionPreference()
  const theme: DiagramTheme = dark ? 'dark' : 'light'

  const selectedIndex = selectedId ? DIAGRAMS.findIndex(d => d.id === selectedId) : -1
  const selected = selectedIndex >= 0 ? DIAGRAMS[selectedIndex] : null

  useEffect(() => {
    if (!selected) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedId(null)
      } else if (event.key === 'ArrowRight') {
        setSelectedId(DIAGRAMS[(selectedIndex + 1) % DIAGRAMS.length].id)
      } else if (event.key === 'ArrowLeft') {
        setSelectedId(DIAGRAMS[(selectedIndex - 1 + DIAGRAMS.length) % DIAGRAMS.length].id)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selected, selectedIndex])

  return <main className={dark ? 'dark' : ''}>
    <header className="topbar">
      <div className="brand">
        <svg width="24" height="24" viewBox="0 0 32 32" fill="currentColor" aria-hidden>
          <path d="M16 1 31 9 16 17 1 9Z"/>
          <path d="m1 15 4-2 11 6 11-6 4 2-15 8Z" opacity=".75"/>
          <path d="m1 21 4-2 11 6 11-6 4 2-15 8Z" opacity=".5"/>
        </svg>
        <h1>Isometric Diagrams</h1>
        <span className="count-badge">{DIAGRAMS.length}</span>
      </div>
      <div className="controls">
        <div className="mode-switch" role="group" aria-label="View mode">
          <button type="button" className="mode-btn" aria-pressed={mode === 'gallery'} onClick={() => setMode('gallery')}>
            Gallery
          </button>
          <button type="button" className="mode-btn" aria-pressed={mode === 'architecture'} onClick={() => setMode('architecture')}>
            All Connected
          </button>
        </div>
        <button className="pill-btn" disabled={reduced} onClick={() => setPaused(p => !p)}>
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
            <path d={paused && !reduced ? 'M6 3 21 12 6 21Z' : 'M5 4h5v16H5zm9 0h5v16h-5z'}/>
          </svg>
          <span>{reduced ? 'Reduced motion' : paused ? 'Resume' : 'Pause'}</span>
        </button>
        <div className="themes" role="group" aria-label="Theme">
          {[false, true].map(value => <button key={String(value)} className="icon-btn" aria-pressed={value === dark}
            aria-label={value ? 'Dark theme' : 'Light theme'} onClick={() => setDark(value)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
              {value ? <path d="M21 13a9 9 0 1 1-10-10 8 8 0 0 0 10 10Z"/> : <>
                <circle cx="12" cy="12" r="4"/>
                <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>
              </>}
            </svg>
          </button>)}
        </div>
      </div>
    </header>

    {mode === 'architecture' ? (
      <SystemArchitecture theme={theme} paused={paused} />
    ) : (
      <section className="gallery-wrap" aria-label="All diagrams">
        <div className="gallery-grid">
          {DIAGRAMS.map(item => (
            <button key={item.id} type="button" className="tile" onClick={() => setSelectedId(item.id)}>
              <div className="tile-art">
                {item.render(theme, paused)}
              </div>
              <div className="tile-meta">
                <span className="tile-title">{item.title}</span>
                <code className="tile-tag">{item.tag}</code>
              </div>
            </button>
          ))}
        </div>
      </section>
    )}

    {selected && (
      <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={selected.title}
        onClick={e => { if (e.target === e.currentTarget) setSelectedId(null) }}>
        <div className="modal-card">
          <div className="modal-header">
            <button type="button" className="pill-btn" onClick={() => setSelectedId(null)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M15 18l-6-6 6-6"/>
              </svg>
              <span>Back to all</span>
            </button>
            <div className="modal-title-group">
              <h2>{selected.title}</h2>
              <code className="tile-tag">{selected.tag}</code>
            </div>
            <div className="modal-nav">
              <button type="button" className="icon-btn" aria-label="Previous diagram"
                onClick={() => setSelectedId(DIAGRAMS[(selectedIndex - 1 + DIAGRAMS.length) % DIAGRAMS.length].id)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M15 18l-6-6 6-6"/>
                </svg>
              </button>
              <button type="button" className="icon-btn" aria-label="Next diagram"
                onClick={() => setSelectedId(DIAGRAMS[(selectedIndex + 1) % DIAGRAMS.length].id)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M9 18l6-6-6-6"/>
                </svg>
              </button>
            </div>
          </div>
          <div className="modal-stage">
            {selected.render(theme, paused)}
          </div>
        </div>
      </div>
    )}
  </main>
}

createRoot(document.getElementById('root')!).render(<Demo/>)
