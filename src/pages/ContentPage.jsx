import { useEffect, useState } from 'react'
import { useParams, Link, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { ArrowUturnLeftIcon, ArrowDownTrayIcon, ShareIcon, ChevronRightIcon, LinkIcon, HomeIcon } from '@heroicons/react/24/outline'
import NotFound from './NotFound.jsx'
import fullData from '../full.json'

function findItemInHierarchy(items, slugPath, currentPath = []) {
  for (const item of items) {
    if (item.slug === slugPath[0]) {
      const newPath = [...currentPath, item]
      if (slugPath.length === 1) {
        return { item, path: newPath }
      }
      if (item.subtopics && item.subtopics.length > 0) {
        const found = findItemInHierarchy(item.subtopics, slugPath.slice(1), newPath)
        if (found) return found
      }
    }
    if (item.subtopics && item.subtopics.length > 0) {
      const found = findItemInHierarchy(item.subtopics, slugPath, currentPath)
      if (found) return found
    }
  }
  return null
}

function countSubtopics(subtopic) {
  if (!subtopic.subtopics || subtopic.subtopics.length === 0) {
    return 1
  }
  return subtopic.subtopics.reduce((count, sub) => count + countSubtopics(sub), 0)
}

function countTopics(topic) {
  if (!topic.subtopics || topic.subtopics.length === 0) {
    return 1
  }
  return topic.subtopics.reduce((count, sub) => count + countSubtopics(sub), 0)
}

// Collect all notes (leaf items without subtopics) in order
function collectAllNotes(items, subjectSlug) {
  const notes = []
  function traverse(items) {
    for (const item of items) {
      if (!item.subtopics || item.subtopics.length === 0) {
        // This is a note (leaf node)
        notes.push({
          slug: item.slug,
          subject: subjectSlug
        })
      } else {
        // Has children, recurse
        traverse(item.subtopics)
      }
    }
  }
  traverse(items)
  return notes
}

export default function ContentPage() {
  const params = useParams()
  const { subject, subtopic, '*': topicPath } = params
  const location = useLocation()
  const navigate = useNavigate()
  const [contentData, setContentData] = useState(null)
  const [subjectData, setSubjectData] = useState(null)
  const [breadcrumbs, setBreadcrumbs] = useState([])
  const [viewMode, setViewMode] = useState('list') // 'list' or 'notes'
  const [allNotes, setAllNotes] = useState([])
  const [currentNoteIndex, setCurrentNoteIndex] = useState(-1)
  const [iframeLoaded, setIframeLoaded] = useState(false)

  // Check if we're on notes page
  const isNotesPage = location.pathname.includes('/ib/') && location.pathname.includes('/notes')
  const isSubjectPage = subject && !topicPath && !isNotesPage && !subtopic
  const isTopicPage = subject && topicPath && !isNotesPage

  // Function to get parent path (one level up in hierarchy)
  const getParentPath = () => {
    if (!subject) return '/'
    
    // Subject page - go to home
    if (isSubjectPage) {
      return '/'
    }
    
    // Notes page - find parent topic path
    if (isNotesPage && subtopic) {
      // Find the note in hierarchy to get its parent path
      const found = fullData.subjects.find(s => s.subject === subject)
      if (!found) return '/'
      
      // Find the note and its parent path
      function findNoteParent(items, targetSlug, parentPath = []) {
        for (const item of items) {
          if (!item.subtopics || item.subtopics.length === 0) {
            // This is a leaf (note)
            if (item.slug === targetSlug) {
              return parentPath
            }
          } else {
            // Has children, check if target is in children
            const newPath = [...parentPath, item]
            const found = findNoteParent(item.subtopics, targetSlug, newPath)
            if (found !== null) return found
          }
        }
        return null
      }
      
      const parentPath = findNoteParent(found.topics, subtopic)
      if (parentPath && parentPath.length > 0) {
        // Build path from parent path
        let path = `/ib/${subject}`
        parentPath.forEach(item => {
          path += `/${item.slug}`
        })
        return path
      } else {
        // No parent path, go to subject page
        return `/ib/${subject}`
      }
    }
    
    // Topic page - remove last segment from topicPath
    if (isTopicPage && topicPath) {
      const slugPath = topicPath.split('/')
      if (slugPath.length > 1) {
        // Remove last segment
        const parentPath = slugPath.slice(0, -1).join('/')
        return `/ib/${subject}/${parentPath}`
      } else {
        // Only one segment, go to subject page
        return `/ib/${subject}`
      }
    }
    
    return '/'
  }

  useEffect(() => {
    const found = fullData.subjects.find(s => s.subject === subject)
    setSubjectData(found)

    if (!found) {
      return
    }

    // Notes page - collect all notes and find current position immediately
    if (isNotesPage) {
      const notes = collectAllNotes(found.topics, subject)
      setAllNotes(notes)
      const currentIndex = notes.findIndex(note => note.slug === subtopic)
      setCurrentNoteIndex(currentIndex)
      setViewMode('notes')
      return
    }

    if (isSubjectPage) {
      // Subject page - show topics
      setContentData({ type: 'subject', data: found })
      setBreadcrumbs([
        { title: 'Subjects', path: '/' },
        { 
          title: subject.replace(/^ib-/, '').replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()).replace(' New', ''), 
          path: `/ib/${subject}` 
        }
      ])
    } else if (isTopicPage) {
      // Topic page - find the topic in hierarchy
      const slugPath = topicPath.split('/')
      const result = findItemInHierarchy(found.topics, slugPath)
      
      if (result) {
        setContentData({ type: 'topic', data: result.item })
        
        // Build breadcrumbs
        const bcPath = []
        let currentPath = `/ib/${subject}`
        bcPath.push({ title: 'Subjects', path: '/' })
        bcPath.push({ 
          title: subject.replace(/^ib-/, '').replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()).replace(' New', ''), 
          path: currentPath 
        })
        
        result.path.forEach((item) => {
          currentPath += `/${item.slug}`
          bcPath.push({ title: item.title, path: currentPath })
        })
        
        setBreadcrumbs(bcPath)
      }
    }
  }, [subject, topicPath, location.pathname, isSubjectPage, isTopicPage, isNotesPage, subtopic])

  // Reset iframe loaded state when navigating to a new note
  useEffect(() => {
    if (isNotesPage && subtopic) {
      setIframeLoaded(false)
    }
  }, [subject, subtopic, isNotesPage])

  // Format subject name (remove "ib-" prefix and format)
  const formatSubjectName = (subjectSlug) => {
    return subjectSlug
      .replace(/^ib-/, '')
      .replace(/-/g, ' ')
      .replace(/\b\w/g, l => l.toUpperCase())
  }

  // Notes page view - render immediately when on notes page and subjectData is available
  if (isNotesPage && subjectData) {
    const htmlPath = `/notes/${subject}/${subtopic}/notes.html`
    const previousNote = currentNoteIndex > 0 ? allNotes[currentNoteIndex - 1] : null
    const nextNote = currentNoteIndex >= 0 && currentNoteIndex < allNotes.length - 1 ? allNotes[currentNoteIndex + 1] : null
    const formattedSubject = formatSubjectName(subject)
    
    // Find the note title and coverImage from the JSON data
    let noteTitle = `${subject} / ${subtopic}`
    let formattedSubtopic = subtopic // fallback if not found in JSON
    let coverImage = subjectData?.coverImage || null
    
    if (subjectData) {
      function findNoteItem(items, targetSlug, path = []) {
        for (const item of items) {
          if (item.slug === targetSlug) {
            return { item, path: [...path, item] }
          }
          if (item.subtopics && item.subtopics.length > 0) {
            const found = findNoteItem(item.subtopics, targetSlug, [...path, item])
            if (found) return found
          }
        }
        return null
      }
      
      const found = subjectData.topics ? findNoteItem(subjectData.topics, subtopic) : null
      if (found) {
        // Use the actual title from JSON
        formattedSubtopic = found.item.title
        // Build title with path: [topic] / [subtopic] / ... / {title}
        const pathParts = found.path.map(item => item.title)
        noteTitle = pathParts.join(' / ')
        
        coverImage = subjectData.coverImage || null
      }
    }
    
    return (
      <div className="w-full h-screen flex flex-col relative overflow-y-hidden overflow-x-hidden">
        {coverImage && (
          <>
            <div 
              className="absolute inset-0 -z-10"
              style={{ backgroundImage: `url(${coverImage})`, backgroundPosition: 'center', backgroundSize: 'cover', filter: 'blur(20px)', transform: 'scale(1.1)', opacity: 0.3 }}
            />
            <div className="absolute inset-0 -z-10 bg-black/40" />
          </>
        )}
        <div className="px-4 py-2 bg-black/20 border-b border-white/10 grid grid-cols-3 items-center relative z-10">
          {/* Mobile layout: Previous, Home, Next */}
          <div className="flex items-center gap-4 justify-start md:hidden">
            {previousNote && (
              <Link
                to={`/ib/${previousNote.subject}/${previousNote.slug}/notes`}
                className="text-neutral-400 no-underline hover:text-neutral-300 text-base py-1 px-2 transition-colors duration-200"
              >
                ← Previous
              </Link>
            )}
          </div>
          <div className="flex items-center justify-center md:hidden">
            <Link
              to="/"
              className="text-neutral-400 bg-transparent border-none cursor-pointer hover:text-neutral-300 transition-colors duration-200 flex items-center gap-2"
              title="Home"
            >
              <HomeIcon className="w-5 h-5" />
            </Link>
          </div>
          <div className="flex items-center gap-4 justify-end md:hidden">
            {nextNote && (
              <Link
                to={`/ib/${nextNote.subject}/${nextNote.slug}/notes`}
                className="text-neutral-400 no-underline hover:text-neutral-300 text-base py-1 px-2 transition-colors duration-200"
              >
                Next →
              </Link>
            )}
          </div>
          
          {/* Desktop layout: Back/Download/Share, Link/URL, Previous/Next */}
          <div className="hidden md:flex items-center gap-4 justify-start">
            <button
              onClick={() => {
                const parentPath = getParentPath()
                navigate(parentPath)
              }}
              className="bg-transparent border-none text-neutral-400 cursor-pointer text-base py-1 px-2 hover:text-neutral-300 transition-colors duration-200 flex items-center gap-2"
            >
              <ArrowUturnLeftIcon className="w-4 h-4" />
              Back
            </button>
            <button
              onClick={() => {
                const htmlPath = `/notes/${subject}/${subtopic}/notes.html`
                const link = document.createElement('a')
                link.href = htmlPath
                link.download = `${subject}-${subtopic}.html`
                document.body.appendChild(link)
                link.click()
                document.body.removeChild(link)
                toast.success('File downloaded')
              }}
              className="bg-transparent border-none text-neutral-400 cursor-pointer text-base py-1 px-2 hover:text-neutral-300 transition-colors duration-200 flex items-center gap-2"
            >
              <ArrowDownTrayIcon className="w-4 h-4" />
              Download
            </button>
            <button
              onClick={async () => {
                if (navigator.share) {
                  await navigator.share({
                    title: `${subject} - ${subtopic}`,
                    url: window.location.href,
                  })
                  toast.message('❤️ Thank you for sharing!')
                }
              }}
              className="bg-transparent border-none text-neutral-400 cursor-pointer text-base py-1 px-2 hover:text-neutral-300 transition-colors duration-200 flex items-center gap-2"
            >
              <ShareIcon className="w-4 h-4" />
              Share
            </button>
          </div>
          <div className="hidden md:flex items-center justify-center">
            <button
              className="text-neutral-400 bg-transparent border-none cursor-pointer underline-offset-2 hover:text-neutral-300 transition-colors duration-200 flex items-center gap-2"
              onClick={() => {
                navigator.clipboard.writeText(window.location.href)
                toast.success('URL copied to clipboard')
              }}
              title="Copy URL"
              type="button"
            >
              <LinkIcon className="w-4 h-4" />
              <span className="line-clamp-1 overflow-hidden text-ellipsis whitespace-nowrap">{formattedSubject.toLowerCase()} / {formattedSubtopic.toLowerCase()}</span>
            </button>
          </div>
          <div className="hidden md:flex items-center gap-4 justify-end">
            {previousNote && (
              <Link
                to={`/ib/${previousNote.subject}/${previousNote.slug}/notes`}
                className="text-neutral-400 no-underline hover:text-neutral-300 text-base py-1 px-2 transition-colors duration-200"
              >
                ← Previous
              </Link>
            )}
            {nextNote && (
              <Link
                to={`/ib/${nextNote.subject}/${nextNote.slug}/notes`}
                className="text-neutral-400 no-underline hover:text-neutral-300 text-base py-1 px-2 transition-colors duration-200"
              >
                Next →
              </Link>
            )}
          </div>
        </div>
        <div className="relative w-full h-full flex-1">
          {!iframeLoaded && (
            <div 
              className="absolute inset-0 w-full h-full"
              style={{ 
                backgroundColor: '#0A0A0A',
                animation: 'pulse-loading 1.5s ease-in-out infinite'
              }}
            />
          )}
          <iframe
            src={htmlPath}
            className={`w-full h-full border-none transition-all duration-700 ease-out ${
              iframeLoaded 
                ? 'opacity-100 scale-100 rounded-none' 
                : 'opacity-0 scale-95 rounded-[3rem]'
            }`}
            title="Notes"
            onLoad={() => setIframeLoaded(true)}
          />
        </div>
      </div>
    )
  }

  if (!contentData || !subjectData) {
    return <NotFound message="204 Error. These notes do not exist." />
  }

  const subjectTitle = subject.replace(/^ib-/, '').replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()).replace(' New', '')

  // Subject page - show topics
  if (contentData.type === 'subject') {
    return (
      <div className="p-8 max-w-6xl mx-auto">
        <div className="mb-4">
          <Link
            to="/"
            className="text-neutral-400 no-underline hover:text-neutral-300 transition-colors duration-200"
          >
            Subjects
          </Link>
          <ChevronRightIcon className="w-4 h-4 mx-2 text-neutral-400 inline" />
          <span className="text-neutral-100">{subjectTitle}</span>
        </div>
        <h1 className="mb-8 text-neutral-100 text-4xl font-medium tracking-tight">{subjectTitle} Notes</h1>
        <div className="mt-4">
          {contentData.data.topics.map((topic) => {
            const subtopicCount = countTopics(topic)
            return (
              <Link
                key={topic.slug}
                to={`/ib/${subject}/${topic.slug}`}
                className="block py-3 px-4 no-underline text-inherit hover:bg-neutral-900 rounded-2xl hover:scale-[1.01] transition-all duration-200 active:scale-[0.99]"
              >
                <h2 className="m-0 mb-1 text-lg text-neutral-100">
                  {topic.title}
                </h2>
                <p className="m-0 text-neutral-400 text-sm">
                  {subtopicCount} {subtopicCount === 1 ? 'subtopic' : 'subtopics'}
                </p>
              </Link>
            )
          })}
        </div>
      </div>
    )
  }

  // Topic page - show subtopics (universal for any nesting depth)
  const topicData = contentData.data
  const hasSubtopic = topicData.subtopics && topicData.subtopics.length > 0
  const currentPath = location.pathname

  // Universal function to determine if an item has nested children
  function hasChildren(item) {
    return item.subtopics && item.subtopics.length > 0
  }

  // Universal function to render any item (topic, subtopic, subsubtopic, etc.)
  function renderItem(item, path) {
    const hasNested = hasChildren(item)
    const itemCount = hasNested ? countSubtopics(item) : 1
    
    if (hasNested) {
      // Has children - link to next level
      return (
        <Link
          key={item.slug}
          to={path}
          className="block py-3 px-4 no-underline text-inherit hover:bg-neutral-900 rounded-2xl hover:scale-[1.01] transition-all duration-200 active:scale-[0.99]"
        >
        <h2 className="m-0 mb-1 text-lg text-neutral-100">
          {item.title}
        </h2>
        <p className="m-0 text-neutral-400 text-sm">
          {itemCount} {itemCount === 1 ? 'subtopic' : 'subtopics'}
        </p>
        </Link>
      )
    } else {
      // Final level - link to notes
      return (
        <Link
          key={item.slug}
          to={`/ib/${subject}/${item.slug}/notes`}
          className="block py-3 px-4 no-underline text-inherit hover:bg-neutral-900 rounded-2xl hover:scale-[1.01] transition-all duration-200 active:scale-[0.99]"
        >
          <h2 className="m-0 mb-1 text-lg text-neutral-100">
            {item.title}
          </h2>
          <p className="m-0 text-neutral-400 text-sm">
            View notes
          </p>
        </Link>
      )
    }
  }

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="mb-4">
        {breadcrumbs.map((bc, index) => (
          <span key={index}>
            {index === breadcrumbs.length - 1 ? (
              <span className="text-neutral-100">{bc.title}</span>
            ) : (
              <Link
                to={bc.path}
                className="text-neutral-400 no-underline hover:text-neutral-300 transition-colors duration-200"
              >
                {bc.title}
              </Link>
            )}
            {index < breadcrumbs.length - 1 && <ChevronRightIcon className="w-4 h-4 mx-2 text-neutral-400 inline" />}
          </span>
        ))}
      </div>
      
      <h1 className="mb-8 text-neutral-100 text-4xl font-medium tracking-tight">{topicData.title} Notes</h1>
      
      {hasSubtopic ? (
        <div className="mt-4">
          {topicData.subtopics.map((item) => {
            const nextPath = `${currentPath}/${item.slug}`
            return renderItem(item, nextPath)
          })}
        </div>
      ) : (
        <div className="p-8 text-center text-neutral-400">
          No subtopics available
        </div>
      )}
    </div>
  )
}
