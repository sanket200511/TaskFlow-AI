import { createBrowserRouter } from 'react-router-dom';
import { AssistantPage } from '@/features/assistant/AssistantPage';
import { ProtectedRoute } from '@/features/auth/components/ProtectedRoute';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { RegisterPage } from '@/features/auth/pages/RegisterPage';
import { CalendarPage } from '@/features/calendar/CalendarPage';
import { CategoriesPage } from '@/features/categories/CategoriesPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { KanbanPage } from '@/features/kanban/KanbanPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { TasksPage } from '@/features/tasks/TasksPage';
import { AppLayout } from '@/layouts/AppLayout';
import { RootLayout } from '@/layouts/RootLayout';

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: '/', element: <DashboardPage /> },
          { path: '/tasks', element: <TasksPage /> },
          { path: '/kanban', element: <KanbanPage /> },
          { path: '/calendar', element: <CalendarPage /> },
          { path: '/categories', element: <CategoriesPage /> },
          { path: '/assistant', element: <AssistantPage /> },
          { path: '/settings', element: <SettingsPage /> },
        ],
      },
    ],
  },
]);
