import { Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import Home from '../pages/Home.jsx'
import About from '../pages/About.jsx'
import Service from '../pages/Service.jsx'
import Contact from '../pages/Contact.jsx'
import Products from '../pages/Products.jsx'
import ProductDetails from '../pages/ProductDetails.jsx'
import Task from '../pages/Task.jsx'
import AIchat from '../pages/AIchat.jsx'
import Chat from '../pages/Chat.jsx'
import PdfChat from '../pages/PdfChat.jsx'
import Login from '../pages/Login.jsx'
import Register from '../pages/Register.jsx'
import './App.css'
import './TaskApp.css'

const TAB_ROUTES = {
  home: '/',
  task: '/task',
  ai: '/ai',
  chat: '/chat',
  'pdf-chat': '/pdf-chat',
  products: '/products',
  about: '/about',
  service: '/service',
  contact: '/contact',
  login: '/login',
  register: '/register',
}

function App() {
  const routerNavigate = useNavigate()

  const handleLegacyNavigate = (target) => {
    if (typeof target !== 'string') return
    const route = TAB_ROUTES[target.toLowerCase()] || target
    routerNavigate(route)
  }

  return (
    <div className="site-shell">
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<Home onNavigate={handleLegacyNavigate} />} />
          <Route path="/home" element={<Navigate to="/" replace />} />
          <Route path="/about" element={<About onNavigate={handleLegacyNavigate} />} />
          <Route path="/service" element={<Service onNavigate={handleLegacyNavigate} />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/products" element={<Products />} />
          <Route path="/products/:id" element={<ProductDetails />} />
          <Route path="/productDetails/:id" element={<ProductDetails />} />
          <Route path="/ai" element={<AIchat />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/task"
            element={
              <ProtectedRoute>
                <Task />
              </ProtectedRoute>
            }
          />
          <Route
            path="/chat"
            element={
              <ProtectedRoute>
                <Chat />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pdf-chat"
            element={
              <ProtectedRoute>
                <PdfChat />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}

export default App
