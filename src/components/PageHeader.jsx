import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { ChevronDownIcon } from '@heroicons/react/24/outline'

export default function PageHeader() {
  const [isOpen, setIsOpen] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  
  // Determine current page type
  const isCheatsheetsPage = location.pathname === '/cheatsheets'
  const isQuestionbankPage = location.pathname.includes('/questionbank')
  let currentPage = 'Notes'
  if (isCheatsheetsPage) currentPage = 'Cheatsheets'
  else if (isQuestionbankPage) currentPage = 'Questionbanks'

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
        <a href="https://pirateib.su" target="_blank" rel="noopener noreferrer" className="no-underline hover:underline">
          Provided by pirateIB
        </a>

        {location.pathname !== '/questionbanks' && (
          <>
            <br />
            <br />
            <span className="text-xl sm:text-lg">
              Try out the NEW  <a href="/questionbanks" className="text-red-500 no-underline hover:underline">
                Questionbanks with AI-powered grading </a> for FREE!
            </span>
          </>
        )}
        
      </h2>

      

      {isOpen && (
        <div 
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center !mb-0"
          onClick={() => setIsOpen(false)}
        >
          <div 
            className="flex flex-col gap-6 items-center mb-6"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => handleOptionClick('/')}
              className="text-white text-5xl sm:text-7xl font-medium tracking-tight hover:opacity-80 hover:scale-110 cursor-pointer"
            >
              Notes
            </button>
            <button
              onClick={() => handleOptionClick('/cheatsheets')}
              className="text-white text-5xl sm:text-7xl font-medium tracking-tight hover:opacity-80 hover:scale-110 cursor-pointer"
            >
              Cheatsheets
            </button>
            <button
              onClick={() => handleOptionClick('/questionbanks')}
              className="text-white text-5xl sm:text-7xl font-medium tracking-tight hover:opacity-80 hover:scale-110 cursor-pointer"
            >
              Questionbanks
            </button>
          </div>
        </div>
      )}
    </>
  )
}
