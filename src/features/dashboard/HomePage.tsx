import {
  ArrowRight,
  ArrowUpRight,
  Banknote,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  GraduationCap,
  Users,
} from 'lucide-react'
import { Link } from 'react-router-dom'

const metrics = [
  { label: 'Total Students', translation: 'एकूण विद्यार्थी', icon: Users },
  { label: 'Total Teachers', translation: 'एकूण शिक्षक', icon: GraduationCap },
  { label: "Today's Attendance", translation: 'आजची उपस्थिती', icon: ClipboardCheck },
  { label: 'Pending Fees', translation: 'बाकी फी', icon: Banknote },
]

const quickActions = [
  { title: 'Student Records', path: '/modules/student', icon: Users },
  { title: 'Homework', path: '/modules/homework', icon: BookOpen },
  { title: 'Attendance', path: '/modules/attendance', icon: ClipboardCheck },
  { title: 'Fee Workspace', path: '/modules/fee', icon: Banknote },
  { title: 'Teaching Diary', path: '/modules/teaching-diary', icon: GraduationCap },
  { title: 'Timetable', path: '/modules/time-table', icon: CalendarDays },
]

export function HomePage() {
  return (
    <div className="dashboard-page">
      <div className="dashboard-welcome">
        <div>
          <div className="eyebrow"><span className="eyebrow-dot" /> SCHOOL OVERVIEW</div>
          <h1>Welcome back, <span>school team.</span></h1>
          <p className="page-intro">A clear view of your school day, key numbers and workspaces.</p>
        </div>
        <Link className="dashboard-all-link" to="/modules">Browse all modules <ArrowRight size={16} /></Link>
      </div>

      <section className="dashboard-metrics" aria-label="School summary">
        {metrics.map(({ label, translation, icon: Icon }) => (
          <article className="metric-card" key={label}>
            <div className="metric-card-top">
              <span className="metric-card-icon"><Icon size={21} /></span>
              <span className="metric-card-value">—</span>
            </div>
            <strong>{label}</strong>
            <span className="metric-card-translation" lang="mr">{translation}</span>
            <span className="metric-card-note">Connect data to view</span>
          </article>
        ))}
      </section>

      <section className="dashboard-body-grid" aria-label="School activity and shortcuts">
        <article className="activities-panel">
          <div className="dashboard-panel-heading">
            <div>
              <span className="section-kicker">YOUR SCHOOL CALENDAR</span>
              <h2>Upcoming Activities</h2>
            </div>
            <Link to="/modules" className="dashboard-view-link">View workspaces <ArrowRight size={15} /></Link>
          </div>

          <div className="activity-preview-list">
            <div className="activity-preview">
              <span className="activity-preview-icon"><CalendarDays size={20} /></span>
              <div className="activity-preview-copy">
                <strong>Academic events</strong>
                <span>Published school events will appear here.</span>
              </div>
              <Link to="/modules/academic-event-management" aria-label="Open academic event management">
                <ArrowUpRight size={17} />
              </Link>
            </div>
            <div className="activity-preview">
              <span className="activity-preview-icon exam-icon"><ClipboardCheck size={20} /></span>
              <div className="activity-preview-copy">
                <strong>Upcoming examinations</strong>
                <span>Exam schedules will appear here once data is connected.</span>
              </div>
              <Link to="/modules/exam" aria-label="Open examination workspace">
                <ArrowUpRight size={17} />
              </Link>
            </div>
          </div>

          <div className="activity-data-note">
            <span className="activity-data-dot" />
            <span>No live school data is connected. Nothing is being shown as sample activity.</span>
          </div>
        </article>

        <article className="quick-actions-panel">
          <div className="dashboard-panel-heading">
            <div>
              <span className="section-kicker">SHORTCUTS</span>
              <h2>Quick Actions</h2>
            </div>
            <span className="quick-action-count">06</span>
          </div>
          <div className="quick-actions-grid">
            {quickActions.map(({ title, path, icon: Icon }) => (
              <Link className="dashboard-quick-action" to={path} key={path}>
                <Icon size={19} />
                <span>{title}</span>
                <ArrowUpRight className="quick-action-arrow" size={15} />
              </Link>
            ))}
          </div>
          <Link to="/modules" className="quick-actions-more">Explore all workspaces <ArrowRight size={15} /></Link>
        </article>
      </section>

      <footer className="dashboard-footer">
        <span>© Northstar School · School management workspace</span>
        <span><i /> Preview mode · Data not connected</span>
      </footer>
    </div>
  )
}
