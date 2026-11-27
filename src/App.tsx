import { Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from './app/AppLayout.tsx'
import { HistoryPage } from './pages/HistoryPage.tsx'
import { ReadingFormPage } from './pages/ReadingFormPage.tsx'
import { ReadingsPage } from './pages/ReadingsPage.tsx'
import { SettingsPage } from './pages/SettingsPage.tsx'
import { UnitFormPage } from './pages/UnitFormPage.tsx'
import { UnitsPage } from './pages/UnitsPage.tsx'

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Navigate to="/historico" replace />} />
        <Route path="/historico" element={<HistoryPage />} />
        <Route path="/registros" element={<ReadingsPage />} />
        <Route path="/registros/novo" element={<ReadingFormPage mode="create" />} />
        <Route path="/registros/:id/editar" element={<ReadingFormPage mode="edit" />} />
        <Route path="/unidades" element={<UnitsPage />} />
        <Route path="/unidades/nova" element={<UnitFormPage mode="create" />} />
        <Route path="/unidades/:id/editar" element={<UnitFormPage mode="edit" />} />
        <Route path="/ajustes" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/historico" replace />} />
    </Routes>
  )
}
