import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { ChevronDownIcon } from '@heroicons/react/24/outline'

export default function PageHeader() {
  const [isOpen, setIsOpen] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  
  // Determine current page type
  const isCheatsheetsPage = location.pathname === '/cheatsheets'
  const isDownloadsPage = location.pathname === '/downloads'
  let currentPage = 'Notes'
  if (isCheatsheetsPage) currentPage = 'Cheatsheets'
  else if (isDownloadsPage) currentPage = 'Downloads'

  const handleOptionClick = (path) => {
    setIsOpen(false)
    navigate(path)
  }

  return (
    <>
      <h1 
        className="text-white mb-5 sm:mb-10 text-4xl sm:text-7xl font-medium tracking-tight text-center cursor-pointer" 
        
        onClick={() => setIsOpen(true)}
      >
        RevisionDojo Archive - {' '}
        <span className="inline-flex items-center gap-2">
          {currentPage}
          <ChevronDownIcon className="w-6 h-6 sm:w-8 sm:h-8" />
        </span>
      </h1>

      <h2
        className="text-white mb-5 sm:mb-20 text-4xl sm:text-2xl font-medium tracking-tight text-center cursor-pointer"
      >
        <a href="https://pirateib.xyz" target="_blank" rel="noopener noreferrer" className="no-underline hover:underline">
          Provided by pirateIB
        </a>
        
      </h2>

      {isOpen && (
        <div 
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center !mb-0"
          onClick={() => setIsOpen(false)}
          style={{ animation: 'fade-in 0.3s ease-out' }}
        >
          <div 
            className="flex flex-col gap-6 items-center mb-6"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => handleOptionClick('/')}
              className="text-white text-5xl sm:text-7xl font-medium tracking-tight hover:opacity-80 transition-all duration-300 ease-out hover:scale-110 cursor-pointer"
              style={{ 
                animation: 'bounce-in 0.3s ease-out'
              }}
            >
              Notes
            </button>
            <button
              onClick={() => handleOptionClick('/cheatsheets')}
              className="text-white text-5xl sm:text-7xl font-medium tracking-tight hover:opacity-80 transition-all duration-300 ease-out hover:scale-110 cursor-pointer"
              style={{ 
                animation: 'bounce-in 0.3s ease-out 0.1s both'
              }}
            >
              Cheatsheets
            </button>
            <button
              onClick={() => handleOptionClick('/downloads')}
              className="text-white text-5xl sm:text-7xl font-medium tracking-tight hover:opacity-80 transition-all duration-300 ease-out hover:scale-110 cursor-pointer"
              style={{ 
                filter: 'drop-shadow(0 0 30px #ffffff80)',
                animation: 'bounce-in 0.6s ease-out 0.2s both'
              }}
            >
              Downloads
            </button>
          </div>
        </div>
      )}
    </>
  )
}
