import { ArrowLeft, LayoutGrid } from 'lucide-react'
import { Link } from 'react-router-dom'

export function ModuleDirectory() {
  return (
    <div className="modules-sidebar-hint-page">
      <div className="eyebrow"><span className="eyebrow-dot" /> YOUR SCHOOL TOOLKIT</div>
      <h1>Choose a <span>workspace.</span></h1>
      <p className="page-intro">All school modules are organized by category in the sidebar.</p>

      <section className="sidebar-hint-card">
        <span className="sidebar-hint-icon"><LayoutGrid size={23} /></span>
        <div>
          <h2>Modules live in the sidebar</h2>
          <p>Expand a category in the left navigation, then select a workspace. Module names stay in the sidebar instead of being repeated here.</p>
        </div>
      </section>

      <Link to="/" className="dashboard-all-link"><ArrowLeft size={16} /> Return to dashboard</Link>
    </div>
  )
}
