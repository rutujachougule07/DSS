import { ArrowLeft, ArrowUpRight, Check, CircleHelp, LockKeyhole } from 'lucide-react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { CumulativeRecordWorkspace } from '../students/CumulativeRecordWorkspace'
import { StudentWorkspace } from '../students/StudentWorkspace'
import { getModuleById } from './moduleCatalog'

export function ModulePage() {
  const { moduleId } = useParams()
  const module = getModuleById(moduleId)

  if (!module) return <Navigate to="/modules" replace />
  if (module.id === 'home') return <Navigate to="/" replace />
  if (module.id === 'student') return <StudentWorkspace />
  if (module.id === 'student-cumulative-record') return <CumulativeRecordWorkspace />

  const Icon = module.icon

  return (
    <div className="module-workspace-page">
      <div className="breadcrumbs">
        <Link to="/modules"><ArrowLeft size={15} /> Module directory</Link>
        <span>/</span><span>{module.category}</span>
      </div>
      <div className="workspace-heading">
        <div className={`workspace-icon tone-${module.tone}`}><Icon size={24} /></div>
        <div className="workspace-title">
          <div className="eyebrow">{module.category.toUpperCase()} WORKSPACE</div>
          <h1>{module.title}<span className="title-period">.</span></h1>
          <p className="page-intro">{module.description}</p>
        </div>
        <span className="workspace-status"><span /> Structure ready</span>
      </div>

      <div className="workspace-layout">
        <section className="workspace-main-card">
          <div className="workspace-card-heading">
            <div>
              <span className="section-kicker">WORKSPACE OVERVIEW</span>
              <h2>Designed around your workflow</h2>
            </div>
            <span className="preview-tag">FOUNDATION</span>
          </div>
          <p className="workspace-description">
            This workspace structure is ready for its school-specific forms, records, and reporting. Data storage and live actions are intentionally not connected in this phase.
          </p>
          <div className="workflow-list">
            {module.workflow.map((step, index) => (
              <div className="workflow-step" key={step}>
                <span className="step-number">{String(index + 1).padStart(2, '0')}</span>
                <span className="step-check"><Check size={15} /></span>
                <span className="step-label">{step}</span>
                {index < module.workflow.length - 1 && <span className="step-connector" />}
              </div>
            ))}
          </div>
          <div className="connection-notice">
            <span className="notice-icon"><LockKeyhole size={17} /></span>
            <div><strong>Data actions are not enabled yet</strong><p>No records are being saved or changed. Database and authentication integration can be added in a later phase.</p></div>
          </div>
        </section>

        <aside className="workspace-aside">
          <section className="aside-card">
            <span className="section-kicker">PLANNED AREAS</span>
            <h2>Inside this workspace</h2>
            <ul className="area-list">
              {module.workspaceAreas.map((area) => (
                <li key={area}><span className="area-dot" />{area}<ArrowUpRight size={14} /></li>
              ))}
            </ul>
          </section>
          <section className="aside-help">
            <span className="help-icon"><CircleHelp size={17} /></span>
            <div><strong>Building the foundation</strong><p>Pages and data workflows for this module are planned for a later implementation phase.</p></div>
          </section>
          <Link to="/modules" className="back-to-directory">Explore another module <ArrowUpRight size={15} /></Link>
        </aside>
      </div>
    </div>
  )
}
