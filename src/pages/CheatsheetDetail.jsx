import { useParams, Link, useNavigate } from 'react-router-dom'
import { useState, useEffect, useRef } from 'react'
import { Viewer, Worker } from '@react-pdf-viewer/core'
import { zoomPlugin } from '@react-pdf-viewer/zoom'
import '@react-pdf-viewer/core/lib/styles/index.css'
import '@react-pdf-viewer/zoom/lib/styles/index.css'
import { ArrowLeftIcon, ArrowUturnLeftIcon } from '@heroicons/react/24/outline'
import { Plus, Minus, Maximize, Download, ChevronLeft, ChevronRight } from 'lucide-react'
import cheatsheetData from '../cheatsheet_info.json'

export default function CheatsheetDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [cheatsheet, setCheatsheet] = useState(null)
  const [loading, setLoading] = useState(true)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [isPdfLoaded, setIsPdfLoaded] = useState(false)
  const viewerContainerRef = useRef(null)

  const zoomPluginInstance = zoomPlugin()
  const { CurrentScale, zoomTo } = zoomPluginInstance

  useEffect(() => {
    const found = cheatsheetData.find((cs) => cs.id === id)
    
    if (found) {
      setCheatsheet(found)
    }
    setLoading(false)
  }, [id])

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement)
    }

    document.addEventListener('fullscreenchange', handleFullscreenChange)
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange)
  }, [])

  // set zoom to 150% on desktop
  useEffect(() => {
    if (isPdfLoaded && cheatsheet && window.innerWidth >= 1024) {
      zoomTo(1.5)
    }
  }, [isPdfLoaded, cheatsheet, zoomTo])

  useEffect(() => {
    setIsPdfLoaded(false)
  }, [cheatsheet])

  const handleFullscreen = async () => {
    if (!viewerContainerRef.current) return

    try {
      if (!document.fullscreenElement) {
        await viewerContainerRef.current.requestFullscreen()
      } else {
        await document.exitFullscreen()
      }
    } catch (error) {
      console.error('Error toggling fullscreen:', error)
    }
  }

  const handleDownload = () => {
    const pdfUrl = `/cheatsheets/${cheatsheet.id}.pdf`
    const link = document.createElement('a')
    link.href = pdfUrl
    link.download = `${cheatsheet.id}.pdf`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0D0D0D] flex items-center justify-center">
        <div className="text-white text-lg">Loading cheatsheet...</div>
      </div>
    )
  }

  if (!cheatsheet) {
    return (
      <div className="min-h-screen bg-[#0D0D0D] flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="text-white text-xl">Cheatsheet not found</div>
          <Link
            to="/cheatsheets"
            className="inline-flex items-center gap-2 text-[#3abff8] hover:text-[#2aa8e0] transition-colors"
          >
            <ArrowLeftIcon className="w-5 h-5" />
            Back to Cheatsheets
          </Link>
        </div>
      </div>
    )
  }

  const pdfUrl = `/cheatsheets/${cheatsheet.id}.pdf`

  // Find previous and next cheatsheets
  const currentIndex = cheatsheetData.findIndex((cs) => cs.id === id)
  const previousCheatsheet = currentIndex > 0 ? cheatsheetData[currentIndex - 1] : null
  const nextCheatsheet = currentIndex < cheatsheetData.length - 1 ? cheatsheetData[currentIndex + 1] : null

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A'
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    })
  }

  return (
    <div className="min-h-screen bg-[#0D0D0D]">
      <div className="w-full mx-auto px-4 py-4 h-screen">
        <div className="flex flex-col lg:flex-row gap-4">
          {/* PDF Viewer - 70% on desktop */}
          <div className="flex-1 lg:w-[70%]">
            <div 
              ref={viewerContainerRef}
              className="bg-neutral-900 rounded-lg overflow-hidden border border-neutral-800 h-[calc(100vh-2rem)]"
            >
              {/* Custom Controls Bar */}
              <div className="flex flex-shrink-0 items-center justify-between gap-2 border-b border-neutral-800 bg-neutral-800 px-3 py-2">
                {/* Zoom Controls - Left */}
                <div className="flex items-center gap-0">
                  <CurrentScale>
                    {(props) => {
                      const { scale } = props
                      const currentScale = scale || 1
                      
                      return (
                        <>
                          <button
                            onClick={() => zoomTo(Math.max(0.5, currentScale - 0.25))}
                            className="inline-flex items-center justify-center rounded-lg font-medium transition-all focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50 h-8 w-8 shrink-0 text-2xl rounded-full text-neutral-400 hover:bg-white/10 hover:text-white focus-visible:ring-white/50"
                            title="Zoom out"
                          >
                            <Minus className="h-4 w-4" />
                          </button>
                          <span className="min-w-[3rem] text-center font-medium text-sm tracking-tight text-white">
                            {Math.round(currentScale * 100)}%
                          </span>
                          <button
                            onClick={() => zoomTo(Math.min(3, currentScale + 0.25))}
                            className="inline-flex items-center justify-center rounded-lg font-medium transition-all focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50 h-8 w-8 shrink-0 text-2xl rounded-full text-neutral-400 hover:bg-white/10 hover:text-white focus-visible:ring-white/50"
                            title="Zoom in"
                            type="button"
                          >
                            <Plus className="h-4 w-4" />
                          </button>
                        </>
                      )
                    }}
                  </CurrentScale>
                </div>
                {/* Right Side Controls */}
                <div className="flex items-center gap-0">
                  <button
                    onClick={handleDownload}
                    className="inline-flex items-center justify-center rounded-lg font-medium transition-all focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50 h-8 w-8 shrink-0 text-2xl text-neutral-400 hover:bg-white/10 hover:text-white focus-visible:ring-white/50"
                    title="Download PDF"
                    type="button"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                  <button
                    onClick={handleFullscreen}
                    className="inline-flex items-center justify-center rounded-lg font-medium transition-all focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50 h-8 w-8 shrink-0 text-2xl text-neutral-400 hover:bg-white/10 hover:text-white focus-visible:ring-white/50"
                    title={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
                    type="button"
                  >
                    <Maximize className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <Worker workerUrl="https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.worker.min.js">
                <div style={{ height: 'calc(100% - 48px)' }}>
                  <Viewer
                    fileUrl={pdfUrl}
                    plugins={[zoomPluginInstance]}
                    onDocumentLoad={() => setIsPdfLoaded(true)}
                  />
                </div>
              </Worker>
            </div>
          </div>

          {/* Info Panel - 30% on desktop */}
          <div className="lg:w-[30%] lg:max-w-md">
            {/* Back button */}
            <Link to="/cheatsheets" className="inline-flex items-center gap-2 text-neutral-500 hover:text-neutral-400 transition-colors mb-4">
              <ArrowUturnLeftIcon className="w-5 h-5" />
              Back to Cheatsheets
            </Link>
            <div className="bg-neutral-900 rounded-t-lg border border-neutral-800 p-6 space-y-6 sticky">
              {/* Title */}
              <div>
                <h1 className="text-white text-2xl font-semibold mb-2">{cheatsheet.title}</h1>
              </div>

              {/* Subject Info */}
              <div className="space-y-4">
                <div>
                  <h2 className="text-neutral-500 text-xs font-medium uppercase tracking-wider mb-2">Subject</h2>
                  <p className="text-white text-base">{cheatsheet.subjectTitle}</p>
                </div>

                {cheatsheet.subjectGroupName && (
                  <div>
                    <h2 className="text-neutral-500 text-xs font-medium uppercase tracking-wider mb-2">Subject Group</h2>
                    <p className="text-white text-base">{cheatsheet.subjectGroupName}</p>
                  </div>
                )}

                {cheatsheet.examBoardSlug && (
                  <div>
                    <h2 className="text-neutral-500 text-xs font-medium uppercase tracking-wider mb-2">Exam Board</h2>
                    <p className="text-white text-base uppercase">{cheatsheet.examBoardSlug}</p>
                  </div>
                )}

                {cheatsheet.description && (
                  <div>
                    <h2 className="text-neutral-500 text-xs font-medium uppercase tracking-wider mb-2">Description</h2>
                    <p className="text-neutral-300 text-sm">{cheatsheet.description}</p>
                  </div>
                )}

                {/* Metadata */}
                <div className="pt-4 border-t border-neutral-800 space-y-3">
                  {cheatsheet.fileSize && (
                    <div className="flex justify-between items-center">
                      <span className="text-neutral-500 text-xs">File Size</span>
                      <span className="text-neutral-300 text-xs">{formatFileSize(cheatsheet.fileSize)}</span>
                    </div>
                  )}
                  {cheatsheet.createdAt && (
                    <div className="flex justify-between items-center">
                      <span className="text-neutral-500 text-xs">Created</span>
                      <span className="text-neutral-300 text-xs">{formatDate(cheatsheet.createdAt)}</span>
                    </div>
                  )}
                  {cheatsheet.subjectSlug && (
                    <div className="flex justify-between items-center">
                      <span className="text-neutral-500 text-xs">Subject Slug</span>
                      <span className="text-neutral-300 text-xs font-mono text-[10px]">{cheatsheet.subjectSlug}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
            {/* Download Button */}
            <button
              onClick={handleDownload}
              className="w-full bg-[#BF83FC] text-[#291d35] rounded-b-lg px-4 py-3 font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity cursor-pointer mb-6"
            >
              <Download className="h-5 w-5" />
              Download PDF
            </button>

            {/* Browse Cheatsheets */}
            <div className="mb-4">
              <h3 className="text-2xl mb-3 font-medium text-white">Browse cheatsheets</h3>
              <div className="grid grid-cols-2 gap-2">
                {/* Previous Button */}
                <div className="min-w-0">
                  {previousCheatsheet ? (
                    <Link to={`/cheatsheets/${previousCheatsheet.id}`} className="block h-full w-full">
                      <button className="inline-flex font-medium transition-all focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50 ring-2 ring-inset rounded-2xl text-neutral-400 ring-white/10 hover:bg-white/10 hover:text-white focus-visible:ring-white/25 w-full items-start gap-2 p-4 h-full">
                        <div className="flex-1 min-w-0 text-left">
                          <div className="flex items-center gap-1 mb-1">
                            <ChevronLeft className="shrink-0 opacity-60 h-5 w-5" />
                            <p className="font-medium text-white text-lg shrink-0">Previous</p>
                          </div>
                          <p className="line-clamp-2 font-medium text-neutral-400 text-sm break-words">
                            {previousCheatsheet.title}
                          </p>
                        </div>
                      </button>
                    </Link>
                  ) : (
                    <button
                      disabled
                      className="inline-flex font-medium transition-all focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50 ring-2 ring-inset rounded-2xl text-neutral-400 ring-white/10 hover:bg-white/10 hover:text-white focus-visible:ring-white/25 w-full items-start gap-2 p-4 h-full"
                    >
                      <div className="flex-1 min-w-0 text-left">
                        <div className="flex items-center gap-1 mb-1">
                          <ChevronLeft className="shrink-0 opacity-60 h-5 w-5" />
                          <p className="font-medium text-white text-lg shrink-0">Previous</p>
                        </div>
                        <p className="line-clamp-2 font-medium text-neutral-400 text-sm break-words">
                          No previous cheatsheet
                        </p>
                      </div>
                    </button>
                  )}
                </div>

                {/* Next Button */}
                <div className="min-w-0">
                  {nextCheatsheet ? (
                    <Link to={`/cheatsheets/${nextCheatsheet.id}`} className="block h-full w-full">
                      <button className="inline-flex font-medium transition-all focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50 ring-2 ring-inset rounded-2xl text-neutral-400 ring-white/10 hover:bg-white/10 hover:text-white focus-visible:ring-white/25 w-full items-start gap-2 p-4 h-full">
                        <div className="flex-1 min-w-0 text-right">
                          <div className="flex items-center justify-end gap-1 mb-1">
                            <p className="font-medium text-white text-lg shrink-0">Next</p>
                            <ChevronRight className="shrink-0 opacity-60 h-5 w-5" />
                          </div>
                          <p className="line-clamp-2 font-medium text-neutral-400 text-sm break-words">
                            {nextCheatsheet.title}
                          </p>
                        </div>
                      </button>
                    </Link>
                  ) : (
                    <button
                      disabled
                      className="inline-flex font-medium transition-all focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50 ring-2 ring-inset rounded-2xl text-neutral-400 ring-white/10 hover:bg-white/10 hover:text-white focus-visible:ring-white/25 w-full items-start gap-2 p-4 h-full"
                    >
                      <div className="flex-1 min-w-0 text-right">
                        <div className="flex items-center justify-end gap-1 mb-1">
                          <p className="font-medium text-white text-lg shrink-0">Next</p>
                          <ChevronRight className="shrink-0 opacity-60 h-5 w-5" />
                        </div>
                        <p className="line-clamp-2 font-medium text-neutral-400 text-sm break-words">
                          No next cheatsheet
                        </p>
                      </div>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}