import { createBrowserRouter, Navigate } from 'react-router'
import HomePage from '../../page/HomePage/HomePage.jsx'
import AboutUsPage from '../../page/AboutUsPage/ui/AboutUsPage.jsx'
import ContactPage from '../../page/ContactPage/ui/ContactPage.jsx'
import GeoPage from '../../page/GeoPage/ui/GeoPage.jsx'
import EventPage from '../../page/EventPage/ui/EventPage.jsx'
import SessionPage from '../../page/SessionPage/ui/SessionPage.jsx'
import AdminPage from '../../page/AdminPage/ui/AdminPage.jsx'

export const router = createBrowserRouter([
  { path: '/', element: <HomePage /> },
  { path: '/events/:eventId', element: <EventPage /> },
  { path: '/sessions/:sessionId', element: <SessionPage /> },
  { path: '/about', element: <AboutUsPage /> },
  { path: '/contacts', element: <ContactPage /> },
  { path: '/geo', element: <GeoPage /> },
  { path: '/admin', element: <AdminPage /> },
  { path: '/order', element: <Navigate to="/" replace /> },
  { path: '*', element: <Navigate to="/" replace /> },
])
