import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import ServerTower, { useReducedMotionPreference } from './ServerTower'
import GPU from './GPU'
import LoadBalancer from './LoadBalancer'
import Monitoring from './Monitoring'
import AccessControl from './AccessControl'
import DnsRecords from './DnsRecords'
import TlsCertificate from './TlsCertificate'
import ApiGateway from './ApiGateway'
import ContainerRegistry from './ContainerRegistry'
import RateLimiting from './RateLimiting'
import GpuNode from './GpuNode'
import Evaluation from './Evaluation'
import Retrieval from './Retrieval'
import Database from './Database'
import ContainerCluster from './ContainerCluster'
import MessageQueue from './MessageQueue'
import Cache from './Cache'
import './demo.css'

function Demo() {
  const [dark, setDark] = useState(false)
  const [paused, setPaused] = useState(false)
  const [view, setView] = useState<'tower' | 'gpu' | 'lb' | 'monitoring' | 'access' | 'dns' | 'tls' | 'api' | 'registry' | 'rate' | 'gpunode' | 'eval' | 'retrieval' | 'database' | 'cluster' | 'queue' | 'cache'>('cache')
  const reduced = useReducedMotionPreference()
  return <main className={dark ? 'dark' : ''}>
    <header>
      <h1>
        <svg width="34" height="34" viewBox="0 0 32 32" fill="currentColor" aria-hidden>
          <path d="M16 1 31 9 16 17 1 9Z"/>
          <path d="m1 15 4-2 11 6 11-6 4 2-15 8Z" opacity=".75"/>
          <path d="m1 21 4-2 11 6 11-6 4 2-15 8Z" opacity=".5"/>
        </svg>
        {view === 'cache' ? 'Cache' : view === 'queue' ? 'Message Queue' : view === 'cluster' ? 'Container Cluster' : view === 'database' ? 'Database' : view === 'retrieval' ? 'Retrieval' : view === 'eval' ? 'Evaluation' : view === 'gpunode' ? 'GPU Node' : view === 'rate' ? 'Rate Limiting' : view === 'registry' ? 'Container Registry' : view === 'api' ? 'API Gateway' : view === 'tls' ? 'TLS Certificate' : view === 'dns' ? 'DNS Records' : view === 'access' ? 'Access Control' : view === 'monitoring' ? 'Monitoring' : view === 'lb' ? 'Load Balancer' : view === 'gpu' ? 'GPU' : 'Server Stack'}
      </h1>
      <div className="controls">
        <div className="switcher" role="group" aria-label="Component">
          <button aria-pressed={view === 'tower'} onClick={() => setView('tower')}>Tower</button>
          <button aria-pressed={view === 'gpu'} onClick={() => setView('gpu')}>GPU</button>
          <button aria-pressed={view === 'lb'} onClick={() => setView('lb')}>Load Balancer</button>
          <button aria-pressed={view === 'monitoring'} onClick={() => setView('monitoring')}>Monitoring</button>
          <button aria-pressed={view === 'access'} onClick={() => setView('access')}>Access Control</button>
          <button aria-pressed={view === 'dns'} onClick={() => setView('dns')}>DNS</button>
          <button aria-pressed={view === 'tls'} onClick={() => setView('tls')}>TLS</button>
          <button aria-pressed={view === 'api'} onClick={() => setView('api')}>API</button>
          <button aria-pressed={view === 'registry'} onClick={() => setView('registry')}>Registry</button>
          <button aria-pressed={view === 'rate'} onClick={() => setView('rate')}>Rate Limit</button>
          <button aria-pressed={view === 'gpunode'} onClick={() => setView('gpunode')}>GPU Node</button>
          <button aria-pressed={view === 'eval'} onClick={() => setView('eval')}>Eval</button>
          <button aria-pressed={view === 'retrieval'} onClick={() => setView('retrieval')}>Retrieval</button>
          <button aria-pressed={view === 'database'} onClick={() => setView('database')}>Database</button>
          <button aria-pressed={view === 'cluster'} onClick={() => setView('cluster')}>Cluster</button>
          <button aria-pressed={view === 'queue'} onClick={() => setView('queue')}>Queue</button>
          <button aria-pressed={view === 'cache'} onClick={() => setView('cache')}>Cache</button>
        </div>
        <div className="themes" role="group" aria-label="Theme">
          {[false, true].map(value => <button key={String(value)} aria-pressed={value === dark}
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
    <div className="stage">
      {view === 'cache'
        ? <Cache theme={dark ? 'dark' : 'light'} paused={paused}/>
        : view === 'queue'
          ? <MessageQueue theme={dark ? 'dark' : 'light'} paused={paused}/>
        : view === 'cluster'
          ? <ContainerCluster theme={dark ? 'dark' : 'light'} paused={paused}/>
        : view === 'database'
          ? <Database theme={dark ? 'dark' : 'light'} paused={paused}/>
        : view === 'retrieval'
          ? <Retrieval theme={dark ? 'dark' : 'light'} paused={paused}/>
        : view === 'eval'
          ? <Evaluation theme={dark ? 'dark' : 'light'} paused={paused}/>
          : view === 'gpunode'
            ? <GpuNode theme={dark ? 'dark' : 'light'} paused={paused}/>
            : view === 'rate'
              ? <RateLimiting theme={dark ? 'dark' : 'light'} paused={paused}/>
              : view === 'registry'
                ? <ContainerRegistry theme={dark ? 'dark' : 'light'} paused={paused}/>
                : view === 'api'
                  ? <ApiGateway theme={dark ? 'dark' : 'light'} paused={paused}/>
                  : view === 'tls'
                    ? <TlsCertificate theme={dark ? 'dark' : 'light'} paused={paused}/>
                    : view === 'dns'
                      ? <DnsRecords theme={dark ? 'dark' : 'light'} paused={paused}/>
                      : view === 'access'
                        ? <AccessControl theme={dark ? 'dark' : 'light'} paused={paused}/>
                        : view === 'monitoring'
                          ? <Monitoring theme={dark ? 'dark' : 'light'} paused={paused}/>
                          : view === 'lb'
                            ? <LoadBalancer theme={dark ? 'dark' : 'light'} paused={paused}/>
                            : view === 'gpu'
                              ? <GPU theme={dark ? 'dark' : 'light'} paused={paused}/>
                              : <ServerTower theme={dark ? 'dark' : 'light'} paused={paused}/>}
    </div>
    <footer>
      <button className="playback" disabled={reduced} onClick={() => setPaused(!paused)}>
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <path d={paused && !reduced ? 'M6 3 21 12 6 21Z' : 'M5 4h5v16H5zm9 0h5v16h-5z'}/>
        </svg>
        {reduced ? 'Reduced motion' : paused ? 'Resume animation' : 'Pause animation'}
      </button>
    </footer>
  </main>
}

createRoot(document.getElementById('root')!).render(<Demo/>)
