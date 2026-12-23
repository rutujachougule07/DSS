import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { HomePage } from './features/dashboard/HomePage'
import { ModuleDirectory } from './features/modules/ModuleDirectory'
import { ModulePage } from './features/modules/ModulePage'

function App() {
  return (
    <BrowserRouter>
      <AppShell>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/modules" element={<Navigate to="/" replace />} />
          <Route path="/modules/:moduleId" element={<ModulePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>
    </BrowserRouter>
  )
}

export default App
