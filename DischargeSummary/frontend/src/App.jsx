import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import Dashboard   from './pages/Dashboard'
import FormPage    from './pages/FormPage'
import PreviewPage from './pages/PreviewPage'

export default function App() {
  return (
    <BrowserRouter>
      <Toaster position="top-right" toastOptions={{ duration: 3000 }} />
      <Routes>
        <Route path="/"             element={<Dashboard />} />
        <Route path="/form/:admissionId"    element={<FormPage />} />
        <Route path="/preview/:admissionId" element={<PreviewPage />} />
        <Route path="*"                     element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
