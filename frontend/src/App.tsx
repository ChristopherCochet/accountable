import { Route, Routes } from 'react-router'
import { Layout } from './components/Layout'
import { ContactList } from './features/contacts/ContactList'
import { ContactPage } from './features/contacts/ContactPage'
import { DashboardPage } from './features/dashboard/DashboardPage'
import { DealList } from './features/deals/DealList'
import { DealPage } from './features/deals/DealPage'
import { OrganizationList } from './features/organizations/OrganizationList'
import { OrganizationPage } from './features/organizations/OrganizationPage'
import { PipelinePage } from './features/pipeline/PipelinePage'

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<DashboardPage />} />
        <Route path="organizations" element={<OrganizationList />} />
        <Route path="organizations/:id" element={<OrganizationPage />} />
        <Route path="contacts" element={<ContactList />} />
        <Route path="contacts/:id" element={<ContactPage />} />
        <Route path="deals" element={<DealList />} />
        <Route path="deals/:id" element={<DealPage />} />
        <Route path="pipeline" element={<PipelinePage />} />
      </Route>
    </Routes>
  )
}
