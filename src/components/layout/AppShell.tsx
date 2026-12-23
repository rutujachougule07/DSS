import { useMemo, useState, type ReactNode } from 'react'
import {
  ArrowUpRight,
  Bell,
  ChevronDown,
  FileText,
  GraduationCap,
  House,
  LayoutGrid,
  Menu,
  Search,
  UserPlus,
  X,
} from 'lucide-react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { getModuleById, modules } from '../../features/modules/moduleCatalog'

type AppShellProps = {
  children: ReactNode
}

export function AppShell({ children }: AppShellProps) {
  const [query, setQuery] = useState('')
  const [profileOpen, setProfileOpen] = useState(false)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const location = useLocation()
  const currentModule = getModuleById(location.pathname.split('/').pop())
  const searchResults = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    if (!normalizedQuery) return []
    return modules
      .filter((module) =>
        `${module.title} ${module.category} ${module.description}`
          .toLowerCase()
          .includes(normalizedQuery),
      )
      .slice(0, 6)
  }, [query])

  const currentPage = location.pathname === '/'
    ? 'Home'
    : location.pathname === '/modules'
      ? 'Module directory'
      : currentModule?.title ?? 'Workspace'

  function clearSearch() {
    setQuery('')
  }

  return (
    <div className="app-frame">
      {mobileSidebarOpen && (
        <button
          className="sidebar-scrim"
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}
      <aside className={`app-sidebar${mobileSidebarOpen ? ' sidebar-open' : ''}`} aria-label="Primary navigation">
        <div className="sidebar-brand-row">
          <Link className="brand-mark" to="/" aria-label="Northstar School home" onClick={() => setMobileSidebarOpen(false)}>
            <span className="brand-symbol"><GraduationCap size={21} strokeWidth={2.2} /></span>
          </Link>
          <span className="sidebar-brand-copy"><strong>Northstar</strong><small>SCHOOL WORKSPACE</small></span>
          <button className="sidebar-close" type="button" aria-label="Close navigation" onClick={() => setMobileSidebarOpen(false)}>
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {modules.map((module) => {
            const Icon = module.icon
            const path = module.id === 'home' ? '/' : `/modules/${module.id}`
            const isStudentModule = module.id === 'student'
            const isStudentRoute = location.pathname === '/modules/student'
            const searchParams = new URLSearchParams(location.search)
            const currentTab = searchParams.get('tab')

            return (
              <div key={module.id}>
                <NavLink
                  end
                  className={({ isActive }) => `sidebar-link${isActive ? ' is-active' : ''}`}
                  to={path}
                  onClick={() => setMobileSidebarOpen(false)}
                >
                  <Icon size={17} />
                  <span>{module.title}</span>
                </NavLink>
                {isStudentModule && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', paddingLeft: '1.1rem', marginTop: '0.35rem', marginBottom: '0.35rem' }}>
                    <Link
                      to="/modules/student"
                      className={`sidebar-link${isStudentRoute && !currentTab ? ' is-active' : ''}`}
                      style={{ fontSize: '0.84rem', padding: '0.5rem 0.75rem' }}
                      onClick={() => setMobileSidebarOpen(false)}
                    >
                      <UserPlus size={15} />
                      <span>New Students</span>
                    </Link>
                    <Link
                      to="/modules/student?tab=forms"
                      className={`sidebar-link${isStudentRoute && currentTab === 'forms' ? ' is-active' : ''}`}
                      style={{ fontSize: '0.84rem', padding: '0.5rem 0.75rem' }}
                      onClick={() => setMobileSidebarOpen(false)}
                    >
                      <FileText size={15} />
                      <span>Forms</span>
                    </Link>
                    <Link
                      to="/modules/student?tab=reports"
                      className={`sidebar-link${isStudentRoute && currentTab === 'reports' ? ' is-active' : ''}`}
                      style={{ fontSize: '0.84rem', padding: '0.5rem 0.75rem' }}
                      onClick={() => setMobileSidebarOpen(false)}
                    >
                      <FileText size={15} />
                      <span>Reports</span>
                    </Link>
                    <Link
                      to="/modules/student?tab=import-export"
                      className={`sidebar-link${isStudentRoute && currentTab === 'import-export' ? ' is-active' : ''}`}
                      style={{ fontSize: '0.84rem', padding: '0.5rem 0.75rem' }}
                      onClick={() => setMobileSidebarOpen(false)}
                    >
                      <ArrowUpRight size={15} />
                      <span>Import/Export</span>
                    </Link>
                    <Link
                      to="/modules/student?tab=promote"
                      className={`sidebar-link${isStudentRoute && currentTab === 'promote' ? ' is-active' : ''}`}
                      style={{ fontSize: '0.84rem', padding: '0.5rem 0.75rem' }}
                      onClick={() => setMobileSidebarOpen(false)}
                    >
                      <GraduationCap size={15} />
                      <span>Promote Students</span>
                    </Link>
                  </div>
                )}
              </div>
            )
          })}
        </nav>

      </aside>

      <div className="app-main">
        <header className="topbar">
          <div className="topbar-context">
            <span className="topbar-context-mark"><LayoutGrid size={16} /></span>
            <span className="topbar-context-copy"><strong>{currentPage}</strong><small>Northstar School</small></span>
          </div>

          <div className="topbar-tools">
            <div className="global-search">
              <Search size={17} />
              <input
                aria-label="Search modules"
                placeholder="Search modules"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') clearSearch()
                }}
              />
              {query ? (
                <button className="search-clear" type="button" onClick={clearSearch} aria-label="Clear search">
                  <X size={15} />
                </button>
              ) : (
                <kbd>⌘ K</kbd>
              )}
              {query && (
                <div className="search-results">
                  {searchResults.length > 0 ? searchResults.map((module) => {
                    const Icon = module.icon
                    return (
                      <Link
                        className="search-result"
                        key={module.id}
                        to={module.id === 'home' ? '/' : `/modules/${module.id}`}
                        onClick={clearSearch}
                      >
                        <span className={`mini-icon tone-${module.tone}`}><Icon size={16} /></span>
                        <span><strong>{module.title}</strong><small>{module.category}</small></span>
                        <ArrowUpRight size={15} />
                      </Link>
                    )
                  }) : <p className="search-empty">No modules match “{query}”.</p>}
                </div>
              )}
            </div>
            <span className="topbar-divider" />
            <button className="icon-button" type="button" aria-label="Notifications are not connected in this preview" title="Notifications will appear after data is connected">
              <Bell size={18} />
            </button>
            <button
              className={`profile-chip${profileOpen ? ' profile-open' : ''}`}
              type="button"
              aria-expanded={profileOpen}
              onClick={() => setProfileOpen((open) => !open)}
            >
              <span className="profile-avatar">AD</span>
              <span className="profile-copy"><strong>Admin</strong><small>Preview role</small></span>
              <ChevronDown size={15} />
            </button>
          </div>
          {profileOpen && (
            <div className="profile-popover">
              <strong>Administrator preview</strong>
              <p>Authentication and role permissions are not connected yet.</p>
              <Link to="/modules" onClick={() => setProfileOpen(false)}>Browse workspaces <ArrowUpRight size={14} /></Link>
            </div>
          )}
        </header>

        <div className="mobile-context">
          <span>{currentPage}</span>
          <div className="mobile-context-actions">
            <button type="button" aria-label="Open module search" onClick={() => {
              document.querySelector<HTMLInputElement>('.global-search input')?.focus()
            }}>
              <Search size={18} />
            </button>
            <button
              type="button"
              aria-label="Open workspace navigation"
              aria-expanded={mobileSidebarOpen}
              onClick={() => setMobileSidebarOpen(true)}
            >
              <Menu size={18} />
            </button>
          </div>
        </div>

        <main className="page-content" key={`${location.pathname}${location.search}`}>{children}</main>
      </div>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        <NavLink end to="/" className={({ isActive }) => `mobile-nav-link${isActive ? ' is-active' : ''}`}>
          <House size={19} /><span>Home</span>
        </NavLink>
        <NavLink to="/modules" className={({ isActive }) => `mobile-nav-link${isActive ? ' is-active' : ''}`}>
          <LayoutGrid size={19} /><span>Modules</span>
        </NavLink>
      </nav>
    </div>
  )
}
