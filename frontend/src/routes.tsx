import { createBrowserRouter, Navigate } from 'react-router-dom'
import { ProtectedRoute } from './auth/ProtectedRoute'
import { RootProviders } from './auth/RootProviders'
import { LoginPage } from './features/auth/LoginPage'
import { RegisterPage } from './features/auth/RegisterPage'
import { ChatPage } from './features/assistant/ChatPage'
import { AssistantHistoryRedirect } from './features/assistant/AssistantHistoryRedirect'
import { AnalyticsPage } from './features/analytics/AnalyticsPage'
import { AddExpensePage, ExpensesPage } from './features/expenses/ExpensesPage'
import { EditExpensePage } from './features/expenses/EditExpensePage'
import { ExpenseDetailsPage } from './features/expenses/ExpenseDetailsPage'
import { DashboardPage } from './features/dashboard/DashboardPage'
import { AppLayout } from './layouts/AppLayout'
import { AuthLayout } from './layouts/AuthLayout'

export const router = createBrowserRouter([
  {
    element: <RootProviders />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          { path: '/login', element: <LoginPage /> },
          { path: '/register', element: <RegisterPage /> },
        ],
      },
      {
        path: '/',
        element: (
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        ),
        children: [
          { index: true, element: <DashboardPage /> },
          { path: 'expenses', element: <ExpensesPage /> },
          { path: 'expenses/new', element: <AddExpensePage /> },
          { path: 'expenses/:id', element: <ExpenseDetailsPage /> },
          { path: 'expenses/:id/edit', element: <EditExpensePage /> },
          { path: 'analytics', element: <AnalyticsPage /> },
          { path: 'assistant', element: <ChatPage /> },
          { path: 'assistant/history', element: <AssistantHistoryRedirect /> },
          { path: 'assistant/:conversationId', element: <ChatPage /> },
          { path: '*', element: <Navigate to="/" replace /> },
        ],
      },
    ],
  },
])