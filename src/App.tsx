import { Tooltip } from 'radix-ui'
import { lazy } from 'react'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { useAppEffects } from '@/hooks/useAppEffects'
import { useAppStore } from '@/store/appStore'
import { FxLayer } from '@/components/fx/FxLayer'
import { AppShell } from '@/components/layout/AppShell'
import { EngineProvider } from '@/components/providers/EngineProvider'
import ErrorPage from '@/pages/ErrorPage'
import Onboarding from '@/pages/Onboarding'
import TodayPage from '@/pages/TodayPage'

const GoalsPage = lazy(() => import('@/pages/GoalsPage'))
const GoalDetailPage = lazy(() => import('@/pages/GoalDetailPage'))
const TasksPage = lazy(() => import('@/pages/TasksPage'))
const SummaryPage = lazy(() => import('@/pages/SummaryPage'))
const AchievementsPage = lazy(() => import('@/pages/AchievementsPage'))
const JourneyPage = lazy(() => import('@/pages/JourneyPage'))
const SettingsPage = lazy(() => import('@/pages/SettingsPage'))
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'))

const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: <TodayPage /> },
      { path: 'metas', element: <GoalsPage /> },
      { path: 'metas/:id', element: <GoalDetailPage /> },
      { path: 'tarefas', element: <TasksPage /> },
      { path: 'jornada', element: <JourneyPage /> },
      { path: 'resumos', element: <SummaryPage /> },
      { path: 'conquistas', element: <AchievementsPage /> },
      { path: 'ajustes', element: <SettingsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])

export default function App() {
  useAppEffects()
  const onboarded = useAppStore((s) => s.onboarded)
  return (
    <Tooltip.Provider delayDuration={300}>
      <EngineProvider>
        {onboarded ? <RouterProvider router={router} /> : <Onboarding />}
        <FxLayer />
      </EngineProvider>
    </Tooltip.Provider>
  )
}
