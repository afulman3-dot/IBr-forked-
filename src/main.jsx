import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Toaster } from 'sonner'
import './index.css'
import Home from './pages/Home.jsx'
import ContentPage from './pages/ContentPage.jsx'
import NotFound from './pages/NotFound.jsx'
import Cheatsheets from './pages/Cheatsheets.jsx'
import CheatsheetDetail from './pages/CheatsheetDetail.jsx'
import Questionbanks from './pages/Questionbanks.jsx'
import QuestionbankContentPage from './pages/QuestionbankContentPage.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/cheatsheets" element={<Cheatsheets />} />
        <Route path="/cheatsheets/:id" element={<CheatsheetDetail />} />
        <Route path="/questionbanks" element={<Questionbanks />} />
        <Route path="/questionbank/:subject" element={<QuestionbankContentPage />} />
        <Route path="/questionbank/:subject/*" element={<QuestionbankContentPage />} />
        <Route path="/ib/:subject" element={<ContentPage />} />
        <Route path="/ib/:subject/*" element={<ContentPage />} />
        <Route path="/ib/:subject/:subtopic/notes" element={<ContentPage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <Toaster theme="dark" position="bottom-center" />
    </BrowserRouter>
  </StrictMode>,
)
