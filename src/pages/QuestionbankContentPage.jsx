import { useEffect, useMemo, useState } from 'react'
import { useParams, Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowUturnLeftIcon, ChevronRightIcon, HomeIcon, MoonIcon, SunIcon } from '@heroicons/react/24/outline'
import NotFound from './NotFound.jsx'
import questionbankData from '../questionbank_info.json'

// Filter out items with questionbank: false recursively
function filterQuestionbankItems(items) {
  if (!items || items.length === 0) {
    return []
  }
  
  return items
    .filter(item => item.questionbank !== false)
    .map(item => {
      const filtered = { ...item }
      if (item.topics && item.topics.length > 0) {
        filtered.topics = filterQuestionbankItems(item.topics)
      }
      return filtered
    })
}

function hasVisibleChildren(item) {
  return Boolean(item?.topics && item.topics.length > 0)
}

// Find item in questionbank hierarchy (expects already-filtered data)
function findQuestionbankItem(items, slugPath) {
  if (!items || items.length === 0) return null
  if (!slugPath || slugPath.length === 0) return null

  const path = []
  let currentItems = items

  for (const slug of slugPath) {
    const next = currentItems.find((i) => i.slug === slug)
    if (!next) return null
    path.push(next)
    currentItems = next.topics || []
  }

  return { item: path[path.length - 1], path }
}

function countQuestionbankTopics(topic) {
  // Only count items with questionbank: true
  if (!topic.topics || topic.topics.length === 0) {
    return topic.questionbank === true ? 1 : 0
  }
  return topic.topics.reduce((count, sub) => count + countQuestionbankTopics(sub), 0)
}

export default function QuestionbankContentPage() {
  const params = useParams()
  const { subject, '*': topicPath } = params
  const location = useLocation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [iframeLoaded, setIframeLoaded] = useState(false)
  const [isDarkMode, setIsDarkMode] = useState(true)

  // Check if we're viewing a questionbank page
  const isViewPage = location.pathname.includes('/view')
  const rawSegments = useMemo(() => (topicPath || '').split('/').filter(Boolean), [topicPath])
  const slugSegments = useMemo(() => {
    if (!isViewPage) return rawSegments
    // wildcard param typically ends with "/view"
    if (rawSegments.length > 0 && rawSegments[rawSegments.length - 1] === 'view') {
      return rawSegments.slice(0, -1)
    }
    // fallback: older logic used replace('/view','')
    return (topicPath || '').replace('/view', '').split('/').filter(Boolean)
  }, [isViewPage, rawSegments, topicPath])

  const isSubjectPage = Boolean(subject && slugSegments.length === 0 && !isViewPage)
  const isTopicPage = Boolean(subject && slugSegments.length > 0 && !isViewPage)

  const subjectEntry = useMemo(() => {
    if (!subject) return null
    return questionbankData.subjects.find(s => s.subject === subject) || null
  }, [subject])

  const filteredSubjectEntry = useMemo(() => {
    if (!subjectEntry) return null
    return { ...subjectEntry, topics: filterQuestionbankItems(subjectEntry.topics) }
  }, [subjectEntry])

  const selection = useMemo(() => {
    if (!filteredSubjectEntry) return null
    if (slugSegments.length === 0) return null
    return findQuestionbankItem(filteredSubjectEntry.topics, slugSegments)
  }, [filteredSubjectEntry, slugSegments])

  //const subjectTitle = subject ? formatSubjectTitle(subject) : ''
  const subjectTitle = useMemo(() => {
    if (!subjectEntry) return null
    return subjectEntry.formattedName || subjectEntry.subject
  }, [subjectEntry])

  const breadcrumbs = useMemo(() => {
    if (!subject) return []
    if (!selection) return []
    let currentPath = `/questionbank/${subject}`
    const bcPath = [
      { title: 'Questionbanks', path: '/questionbanks' },
      { title: subjectTitle, path: currentPath },
    ]
    selection.path.forEach((item) => {
      currentPath += `/${item.slug}`
      bcPath.push({ title: item.title, path: currentPath })
    })
    return bcPath
  }, [selection, subject, subjectTitle])

  // view-page derived values (no state)
  const viewItem = isViewPage ? selection?.item : null
  const totalPages = viewItem?.pages || 1
  const pageParam = parseInt(searchParams.get('page') || '1', 10)
  const currentPage = Number.isFinite(pageParam)
    ? Math.min(Math.max(pageParam, 1), totalPages)
    : 1
  const htmlPath = viewItem?.filepath ? `${viewItem.filepath}/page${currentPage}.html` : null

  // Reset iframe loaded state when navigating to a new questionbank page
  useEffect(() => {
    if (!isViewPage) return
    if (!htmlPath) return
    setIframeLoaded(false)
  }, [htmlPath, isViewPage])

  const backPath = useMemo(() => {
    if (!subject) return '/questionbanks'
    if (isSubjectPage) return '/questionbanks'

    if (isViewPage) {
      if (slugSegments.length === 0) return `/questionbank/${subject}`
      const item = selection?.item
      const hasChildren = item ? hasVisibleChildren(item) : false

      // If the item has children, back goes to its topic page.
      if (hasChildren) {
        return `/questionbank/${subject}/${slugSegments.join('/')}`
      }

      // If the item has no children, skip the intermediate topic page and go to its parent.
      if (slugSegments.length > 1) {
        return `/questionbank/${subject}/${slugSegments.slice(0, -1).join('/')}`
      }

      return `/questionbank/${subject}`
    }

    if (isTopicPage) {
      if (slugSegments.length > 1) {
        return `/questionbank/${subject}/${slugSegments.slice(0, -1).join('/')}`
      }
      return `/questionbank/${subject}`
    }

    return '/questionbanks'
  }, [isSubjectPage, isTopicPage, isViewPage, selection, slugSegments, subject])

  // Toggle dark mode in iframe
  useEffect(() => {
    const iframe = document.querySelector('iframe[title="Questionbank"]')
    if (iframe && iframe.contentDocument && iframe.contentDocument.body) {
      if (isDarkMode) {
        iframe.contentDocument.body.classList.add('dark')
        iframe.contentDocument.documentElement.classList.add('dark')
      } else {
        iframe.contentDocument.body.classList.remove('dark')
        iframe.contentDocument.documentElement.classList.remove('dark')
      }
    }
  }, [isDarkMode, iframeLoaded])

  // Questionbank page view - render when viewing questionbank pages
  if (isViewPage) {
    if (!viewItem || viewItem.questionbank !== true || !htmlPath) {
      return <NotFound message="Questionbank not found." />
    }

    const previousPage = currentPage > 1 ? currentPage - 1 : null
    const nextPage = currentPage < totalPages ? currentPage + 1 : null

    const handlePageChange = (newPage) => {
      const base = `/questionbank/${subject}/${slugSegments.join('/')}/view`
      navigate(`${base}?page=${newPage}`, { replace: true })
    }

    return (
      <div className="w-full h-screen flex flex-col relative overflow-y-hidden overflow-x-hidden">
        {(
          <>
            <div 
              className="absolute inset-0 -z-10 bg-center bg-cover bg-no-repeat blur-[20px] scale-[1.1]"
              style={{ opacity: isDarkMode ? 0.3 : 0.7 }}
            />
            <div className={`absolute inset-0 -z-10 ${isDarkMode ? 'bg-black/40' : 'bg-black/20'}`} />
          </>
        )}
        <div className="px-4 py-2 bg-black/20 border-b border-white/10 flex flex-row justify-between items-center relative z-10 text-neutral-400 w-full">
          {/* Mobile layout: Previous, Home, Next */}
          <div className="flex items-center gap-4 justify-start md:hidden">
            {previousPage && (
              <button
                onClick={() => handlePageChange(previousPage)}
                className="no-underline hover:text-neutral-300 text-base py-1 px-2 transition-colors duration-200"
              >
                ← Previous
              </button>
            )}
          </div>
          <div className="flex items-center justify-center md:hidden gap-6">
            <Link
              to="/questionbanks"
              className="bg-transparent border-none cursor-pointer hover:text-neutral-300 transition-colors duration-200 flex items-center gap-2"
              title="Home"
            >
              <HomeIcon className="w-5 h-5" />
            </Link>
            <button
              onClick={() => setIsDarkMode(mode => !mode)}
              className="bg-transparent border-none cursor-pointer hover:text-neutral-300 transition-colors duration-200 flex items-center"
              title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
              style={{ padding: 0 }}
              tabIndex={0}
            >
              {isDarkMode ? (
                <SunIcon className="w-5 h-5" />
              ) : (
                <MoonIcon className="w-5 h-5" />
              )}
            </button>
          </div>
          <div className="flex items-center gap-4 justify-end md:hidden">
            {nextPage && (
              <button
                onClick={() => handlePageChange(nextPage)}
                className="no-underline hover:text-neutral-300 text-base py-1 px-2 transition-colors duration-200"
              >
                Next →
              </button>
            )}
          </div>
          
          {/* Desktop layout: Back, Page indicator, Previous/Next */}
          <div className="hidden md:flex items-center gap-4 justify-start">
            <button
              onClick={() => navigate(backPath, { replace: true })}
              className="bg-transparent border-none cursor-pointer text-base py-1 px-2 hover:text-neutral-300 transition-colors duration-200 flex items-center gap-2"
            >
              <ArrowUturnLeftIcon className="w-4 h-4" />
              Back
            </button>
            <button
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="bg-transparent border-none cursor-pointer text-base py-1 px-2 hover:text-neutral-300 transition-colors duration-200 flex items-center gap-2"
            >
              {isDarkMode ? (
                <SunIcon className="w-4 h-4" />
              ) : (
                <MoonIcon className="w-4 h-4" />
              )}
              {isDarkMode ? 'Light' : 'Dark'}
            </button>
          </div>
          <div className="hidden md:flex items-center justify-center">
            <span className="text-neutral-400 text-sm">
              Page {currentPage} of {totalPages}
            </span>
          </div>
          <div className="hidden md:flex items-center gap-4 justify-end">
            {previousPage && (
              <button
                onClick={() => handlePageChange(previousPage)}
                className="no-underline hover:text-neutral-300 text-base py-1 px-2 transition-colors duration-200"
              >
                ← Previous
              </button>
            )}
            {nextPage && (
              <button
                onClick={() => handlePageChange(nextPage)}
                className="no-underline hover:text-neutral-300 text-base py-1 px-2 transition-colors duration-200"
              >
                Next →
              </button>
            )}
          </div>
        </div>
        <div className={`relative w-full h-full flex-1 ${isDarkMode ? 'bg-[#0d0d0d]' : 'bg-white'}`}>
          {!iframeLoaded && (
            <div className="absolute inset-0 w-full h-full flex items-center justify-center bg-[#0A0A0A]">
              <div className="text-center">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-400 mb-4"></div>
                <div className="text-neutral-300 text-lg font-medium">
                  Loading...
                </div>
              </div>
            </div>
          )}
          <iframe
            src={htmlPath}
            className={`w-full h-full border-none transition-all duration-700 ease-out ${
              iframeLoaded 
                ? 'opacity-100 scale-100 rounded-none' 
                : 'opacity-0 scale-95 rounded-[3rem]'
            }`}
            title="Questionbank"
            onLoad={() => setIframeLoaded(true)}
          />
        </div>
      </div>
    )
  }

  if (!filteredSubjectEntry) {
    return <NotFound message="Questionbank not found." />
  }

  // Subject page - show topics
  if (isSubjectPage) {
    return (
      <div className="p-8 max-w-6xl mx-auto">
        <div className="mb-4">
          <Link
            to="/questionbanks"
            className="text-neutral-400 no-underline hover:text-neutral-300 transition-colors duration-200"
          >
            Questionbanks
          </Link>
          <ChevronRightIcon className="w-4 h-4 mx-2 text-neutral-400 inline" />
          <span className="text-neutral-100">{subjectTitle}</span>
        </div>
        <h1 className="mb-8 text-neutral-100 text-4xl font-medium tracking-tight">{subjectTitle} Questionbanks</h1>
        <div className="mt-4">
          {filteredSubjectEntry.topics.map((topic) => {
            const showChildren = hasVisibleChildren(topic)
            const topicCount = showChildren ? countQuestionbankTopics(topic) : 0
            const hasQB = topic.questionbank === true
            
            // If should show children, allow navigation deeper
            if (showChildren) {
              return (
                <div key={topic.slug} className="block py-3 px-4 hover:bg-neutral-900 rounded-2xl hover:scale-[1.01] transition-all duration-200 active:scale-[0.99]">
                  <Link
                    to={`/questionbank/${subject}/${topic.slug}`}
                    className="no-underline text-inherit"
                  >
                    <h2 className="m-0 mb-1 text-lg text-neutral-100">
                      {topic.title}
                    </h2>
                    <p className="m-0 text-neutral-400 text-sm">
                      {topicCount} {topicCount === 1 ? 'topic' : 'topics'}
                    </p>
                  </Link>
                  {hasQB && (
                    <Link
                      to={`/questionbank/${subject}/${topic.slug}/view`}
                      className="mt-2 inline-block text-sm text-blue-400 hover:text-blue-300 no-underline"
                      onClick={(e) => e.stopPropagation()}
                    >
                      View Questionbank →
                    </Link>
                  )}
                </div>
              )
            }
            
            // If no children but has questionbank, show page count and link to view
            if (hasQB) {
              return (
                <div key={topic.slug} className="block py-3 px-4 hover:bg-neutral-900 rounded-2xl hover:scale-[1.01] transition-all duration-200 active:scale-[0.99]">
                  <Link
                    to={`/questionbank/${subject}/${topic.slug}/view`}
                    className="no-underline text-inherit"
                  >
                    <h2 className="m-0 mb-1 text-lg text-neutral-100">
                      {topic.title}
                    </h2>
                    <p className="m-0 text-neutral-400 text-sm">
                      {topic.pages || 0} pages
                    </p>
                  </Link>
                </div>
              )
            }
            
            return null
          })}
        </div>
      </div>
    )
  }

  if (!isTopicPage || !selection) {
    return <NotFound message="Questionbank not found." />
  }

  // Topic page - show subtopics (universal for any nesting depth)
  const topicData = selection.item
  const hasTopics = topicData.topics && topicData.topics.length > 0
  const relativePath = slugSegments.join('/')

  // Universal function to render any item (topic, subtopic, subsubtopic, etc.)
  function renderItem(item, relativeItemPath) {
    const showChildren = hasVisibleChildren(item)
    const itemCount = showChildren ? countQuestionbankTopics(item) : 0
    const hasQB = item.questionbank === true
    const fullPath = `/questionbank/${subject}${relativeItemPath ? `/${relativeItemPath}` : ''}`
    
    // If should show children, allow navigation deeper
    if (showChildren) {
      return (
        <div key={item.slug} className="block py-3 px-4 hover:bg-neutral-900 rounded-2xl hover:scale-[1.01] transition-all duration-200 active:scale-[0.99]">
          <Link
            to={fullPath}
            className="no-underline text-inherit"
          >
            <h2 className="m-0 mb-1 text-lg text-neutral-100">
              {item.title}
            </h2>
            <p className="m-0 text-neutral-400 text-sm">
              {itemCount} {itemCount === 1 ? 'topic' : 'topics'}
            </p>
          </Link>
          {hasQB && (
            <Link
              to={`${fullPath}/view`}
              className="mt-2 inline-block text-sm text-blue-400 hover:text-blue-300 no-underline"
              onClick={(e) => e.stopPropagation()}
            >
              View Questionbank →
            </Link>
          )}
        </div>
      )
    }
    
    // If no children but has questionbank, show page count and link to view
    if (hasQB) {
      return (
        <div key={item.slug} className="block py-3 px-4 hover:bg-neutral-900 rounded-2xl hover:scale-[1.01] transition-all duration-200 active:scale-[0.99]">
          <Link
            to={`${fullPath}/view`}
            className="no-underline text-inherit"
          >
            <h2 className="m-0 mb-1 text-lg text-neutral-100">
              {item.title}
            </h2>
            <p className="m-0 text-neutral-400 text-sm">
              {item.pages || 0} pages
            </p>
          </Link>
        </div>
      )
    }
    return null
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
      
      <h1 className="mb-8 text-neutral-100 text-4xl font-medium tracking-tight">{topicData.title} Questionbanks</h1>
      
      {hasTopics && topicData.topics.length > 0 ? (
        <div className="mt-4">
          {topicData.topics.map((item) => {
            const nextRelativePath = relativePath ? `${relativePath}/${item.slug}` : item.slug
            return renderItem(item, nextRelativePath)
          })}
        </div>
      ) : (
        <div className="p-8 text-center text-neutral-400">
          {topicData.questionbank ? (
            <Link
              to={`/questionbank/${subject}${relativePath ? `/${relativePath}` : ''}/view`}
              className="text-blue-400 hover:text-blue-300 no-underline"
            >
              View Questionbank →
            </Link>
          ) : (
            'No topics available'
          )}
        </div>
      )}
    </div>
  )
}

