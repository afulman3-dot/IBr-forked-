import { useState, useMemo } from 'react'
import Fuse from 'fuse.js'
import { ChevronRightIcon } from '@heroicons/react/24/outline'
import CheatsheetPreview from '../components/CheatsheetPreview.jsx'
import PageHeader from '../components/PageHeader.jsx'
import cheatsheetData from '../cheatsheet_info.json'
import fullData from '../full.json'

const normalizeText = (text) => {
  if (!text) return ''
  return String(text)
    .replace(/&/g, ' and ')
    .replace(/\s+/g, ' ')
    .trim()
}

// Function to find parent topic from a topicTitle
const findParentTopic = (topicTitle, subjectSlug) => {
  if (!topicTitle || !subjectSlug) return null
  
  const subject = fullData.subjects.find(s => s.subject === subjectSlug)
  if (!subject) return null
  
  // Recursive function to find subtopic and return its parent
  function findSubtopicWithParent(items, targetTitle, parent = null) {
    for (const item of items) {
      // Check if this item matches the target title
      if (item.title === targetTitle) {
        return parent // Return the parent topic
      }
      // If this item has subtopics, search recursively
      if (item.subtopics && item.subtopics.length > 0) {
        const found = findSubtopicWithParent(item.subtopics, targetTitle, item)
        if (found !== null) return found
      }
    }
    return null
  }
  
  return findSubtopicWithParent(subject.topics, topicTitle)
}

export default function Cheatsheets() {
  const [searchQuery, setSearchQuery] = useState('')
  const [openModalSubject, setOpenModalSubject] = useState(null)

  const fuse = useMemo(() => {
    // Create normalized data for searching
    const normalizedData = cheatsheetData.map(item => ({
      ...item,
      normalizedTitle: normalizeText(item.title),
      normalizedSubjectTitle: normalizeText(item.subjectTitle),
    }))

    return new Fuse(normalizedData, {
      keys: [
        { name: 'normalizedTitle', weight: 0.7 },
        { name: 'normalizedSubjectTitle', weight: 0.3 },
        { name: 'title', weight: 0.7 },
        { name: 'subjectTitle', weight: 0.3 },
      ],
      threshold: 0.3, // 0.0 = perfect match, 1.0 = match anything
      ignoreLocation: true,
      includeScore: false,
    })
  }, [])

  const filteredCheatsheets = useMemo(() => {
    if (!searchQuery.trim()) return cheatsheetData
    // Normalize the search query
    const normalizedQuery = normalizeText(searchQuery)
    // Search with both original and normalized query
    const results1 = fuse.search(searchQuery)
    const results2 = normalizedQuery !== searchQuery ? fuse.search(normalizedQuery) : []
    
    // Combine and deduplicate results
    const resultMap = new Map()
    ;[...results1, ...results2].forEach(result => {
      resultMap.set(result.item.id, result.item)
    })
    
    return Array.from(resultMap.values())
  }, [searchQuery, fuse])

  // Group filtered cheatsheets by subject
  const { groupedBySubject, subjects } = useMemo(() => {
    const grouped = filteredCheatsheets.reduce((acc, cheatsheet) => {
      const subject = cheatsheet.subjectTitle
      if (!acc[subject]) {
        acc[subject] = []
      }
      acc[subject].push(cheatsheet)
      return acc
    }, {})
    return {
      groupedBySubject: grouped,
      subjects: Object.keys(grouped).sort()
    }
  }, [filteredCheatsheets])

  // Group cheatsheets by parent topic for modal view
  const getGroupedByParentTopic = (subjectTitle) => {
    const subjectCheatsheets = groupedBySubject[subjectTitle] || []
    const grouped = {}
    
    subjectCheatsheets.forEach(cheatsheet => {
      const parentTopic = findParentTopic(cheatsheet.topicTitle, cheatsheet.subjectSlug)
      const groupKey = parentTopic ? parentTopic.title : 'Other'
      
      if (!grouped[groupKey]) {
        grouped[groupKey] = []
      }
      grouped[groupKey].push(cheatsheet)
    })
    
    return grouped
  }

  return (
    <div className="p-8 md:p-12 lg:p-16 max-w-7xl mx-auto space-y-12">
      <PageHeader />
      
      {/* Search Bar */}
      <div className="w-full">
        <input
          type="text"
          placeholder="Search cheatsheets by title or subject..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full px-4 py-3 rounded-xl bg-neutral-900 border-2 border-neutral-800 text-white placeholder-neutral-500 focus:outline-none focus:placeholder-neutral-600 transition-colors text-lg"
        />
      </div>
      
      {subjects.map((subject) => (
        <div key={subject} className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-white text-4xl font-medium">
              {subject}
            </h3>
            <button
              onClick={() => setOpenModalSubject(subject)}
              className="inline-flex items-center justify-center font-medium transition-all focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50 ring-2 ring-inset w-fit px-4 py-2 rounded-full text-neutral-400 ring-neutral-800 hover:bg-neutral-800 hover:text-white focus-visible:ring-neutral-700 gap-1.5"
            >
              View All
              <ChevronRightIcon className="w-5 h-5" />
            </button>
          </div>
          <div className="relative">
            <div className="scrollbar-hide flex gap-3 overflow-x-auto pb-2">
              {groupedBySubject[subject].map((cheatsheet) => (
                <CheatsheetPreview key={cheatsheet.id} cheatsheet={cheatsheet} />
              ))}
            </div>
            <div className="pointer-events-none absolute top-0 right-0 bottom-0 z-10 w-12 bg-gradient-to-l from-[#0D0D0D] to-transparent"></div>
          </div>
        </div>
      ))}

      {/* View All Modal */}
      {openModalSubject && (
        <div 
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-lg flex items-start justify-center overflow-y-auto !mb-0"
          onClick={() => setOpenModalSubject(null)}
          style={{ animation: 'fade-in 0.3s ease-out' }}
        >
          <div 
            className="w-full max-w-7xl p-8 md:p-12 lg:p-16"
            onClick={(e) => e.stopPropagation()}
          >
            <div 
              className="flex items-center justify-between mb-8"
              style={{ animation: 'bounce-in 0.6s ease-out' }}
            >
              <h2 className="text-white text-4xl sm:text-5xl font-medium">
                {openModalSubject}
              </h2>
              <button
                onClick={() => setOpenModalSubject(null)}
                className="text-neutral-400 hover:text-white transition-colors text-lg"
              >
                Close
              </button>
            </div>
            
            <div className="space-y-12">
              {Object.entries(getGroupedByParentTopic(openModalSubject))
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([parentTopic, cheatsheets], topicIndex) => (
                <div 
                  key={parentTopic} 
                  className="space-y-4"
                  style={{ animation: `bounce-in 0.6s ease-out ${0.1 + topicIndex * 0.1}s both` }}
                >
                  <h3 className="text-white text-2xl sm:text-3xl font-medium">
                    {parentTopic}
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {cheatsheets.map((cheatsheet, cheatsheetIndex) => (
                      <div
                        key={cheatsheet.id}
                        style={{ 
                          animation: `bounce-in 0.6s ease-out ${0.2 + topicIndex * 0.1 + cheatsheetIndex * 0.05}s both` 
                        }}
                      >
                        <CheatsheetPreview cheatsheet={cheatsheet} />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}