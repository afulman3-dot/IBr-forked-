import { useState } from 'react'
import { toast } from 'sonner'
import { ArrowDownTrayIcon } from '@heroicons/react/24/outline'
import PageHeader from '../components/PageHeader.jsx'
import fullData from '../full.json'
import cheatsheetData from '../cheatsheet_info.json'
import JSZip from 'jszip'

// Collect all notes from all subjects
function collectAllNotesFromAllSubjects() {
  const allNotes = []
  fullData.subjects.forEach((subject) => {
    function traverse(items, subjectSlug) {
      for (const item of items) {
        if (!item.subtopics || item.subtopics.length === 0) {
          // This is a note (leaf node)
          allNotes.push({
            slug: item.slug,
            subject: subjectSlug,
            title: item.title
          })
        } else {
          // Has children, recurse
          traverse(item.subtopics, subjectSlug)
        }
      }
    }
    if (subject.topics) {
      traverse(subject.topics, subject.subject)
    }
  })
  return allNotes
}

export default function Downloads() {
  const [downloadingNotes, setDownloadingNotes] = useState(false)
  const [downloadingCheatsheets, setDownloadingCheatsheets] = useState(false)
  const [notesProgress, setNotesProgress] = useState(0)
  const [cheatsheetsProgress, setCheatsheetsProgress] = useState(0)

  const handleDownloadNotes = async () => {
    if (downloadingNotes) return
    
    setDownloadingNotes(true)
    setNotesProgress(0)
    
    try {
      const allNotes = collectAllNotesFromAllSubjects()
      const totalNotes = allNotes.length
      const zip = new JSZip()
      
      toast.info(`Starting download of ${totalNotes} notes...`)
      
      // Fetch all notes and add to zip
      for (let i = 0; i < allNotes.length; i++) {
        const note = allNotes[i]
        const notePath = `/notes/${note.subject}/${note.slug}/notes.html`
        
        try {
          const response = await fetch(notePath)
          if (response.ok) {
            const content = await response.text()
            const zipPath = `${note.subject}/${note.slug}.html`
            zip.file(zipPath, content)
          } else {
            console.warn(`Failed to fetch ${notePath}`)
          }
        } catch (error) {
          console.error(`Error fetching ${notePath}:`, error)
        }
        
        setNotesProgress(Math.round(((i + 1) / totalNotes) * 100))
      }
      
      // Generate and download zip
      toast.success('Generating zip file...')
      const blob = await zip.generateAsync({ type: 'blob' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'revisiondojo-all-notes.zip'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
      
      toast.success(`Successfully downloaded ${totalNotes} notes!`)
    } catch (error) {
      console.error('Error downloading notes:', error)
      toast.error('Failed to download notes. Please try again.')
    } finally {
      setDownloadingNotes(false)
      setNotesProgress(0)
    }
  }

  const handleDownloadCheatsheets = async () => {
    if (downloadingCheatsheets) return
    
    setDownloadingCheatsheets(true)
    setCheatsheetsProgress(0)
    
    try {
      const totalCheatsheets = cheatsheetData.length
      const zip = new JSZip()
      
      toast.info(`Starting download of ${totalCheatsheets} cheatsheets...`)
      
      // Fetch all cheatsheets and add to zip
      for (let i = 0; i < cheatsheetData.length; i++) {
        const cheatsheet = cheatsheetData[i]
        const pdfPath = `/cheatsheets/${cheatsheet.id}.pdf`
        
        try {
          const response = await fetch(pdfPath)
          if (response.ok) {
            const blob = await response.blob()
            const zipPath = `${cheatsheet.subjectTitle || 'Other'}/${cheatsheet.title || cheatsheet.id}.pdf`
            zip.file(zipPath, blob)
          } else {
            console.warn(`Failed to fetch ${pdfPath}`)
          }
        } catch (error) {
          console.error(`Error fetching ${pdfPath}:`, error)
        }
        
        setCheatsheetsProgress(Math.round(((i + 1) / totalCheatsheets) * 100))
      }
      
      // Generate and download zip
      toast.success('Generating zip file...')
      const blob = await zip.generateAsync({ type: 'blob' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'revisiondojo-all-cheatsheets.zip'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
      
      toast.success(`Successfully downloaded ${totalCheatsheets} cheatsheets!`)
    } catch (error) {
      console.error('Error downloading cheatsheets:', error)
      toast.error('Failed to download cheatsheets. Please try again.')
    } finally {
      setDownloadingCheatsheets(false)
      setCheatsheetsProgress(0)
    }
  }

  const allNotes = collectAllNotesFromAllSubjects()
  const totalNotes = allNotes.length
  const totalCheatsheets = cheatsheetData.length

  return (
    <div className="p-8 md:p-12 lg:p-16 max-w-7xl mx-auto">
      <PageHeader />
      
      <div className="mt-18 space-y-8">
        <div className="text-center mb-12">
          <h2 className="text-white text-3xl sm:text-4xl font-medium mb-4">
            Download All Content
          </h2>
          <p className="text-neutral-400 text-lg">
            Download all notes and cheatsheets in convenient zip files
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          {/* Notes Download Card */}
          <div className="bg-neutral-900 rounded-2xl border border-neutral-800 p-8 hover:border-neutral-700 transition-all">
            <div className="flex flex-col items-center text-center space-y-6">
              <div className="w-16 h-16 rounded-full bg-[#BF83FC]/20 flex items-center justify-center">
                <ArrowDownTrayIcon className="w-8 h-8 text-[#BF83FC]" />
              </div>
              
              <div>
                <h3 className="text-white text-2xl font-medium mb-2">All Notes</h3>
                <p className="text-neutral-400 text-sm mb-4">
                  {totalNotes.toLocaleString()} notes across all subjects
                </p>
              </div>

              {downloadingNotes && (
                <div className="w-full space-y-2">
                  <div className="w-full bg-neutral-800 rounded-full h-2 overflow-hidden">
                    <div 
                      className="bg-[#BF83FC] h-2 rounded-full transition-all duration-300"
                      style={{ width: `${notesProgress}%` }}
                    />
                  </div>
                  <p className="text-neutral-400 text-xs">
                    Downloading... {notesProgress}%
                  </p>
                </div>
              )}

              <button
                onClick={handleDownloadNotes}
                disabled={downloadingNotes}
                className="w-full bg-[#BF83FC] text-[#291d35] rounded-lg px-6 py-3 font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ArrowDownTrayIcon className="w-5 h-5" />
                {downloadingNotes ? 'Downloading...' : 'Download All Notes'}
              </button>
            </div>
          </div>

          {/* Cheatsheets Download Card */}
          <div className="bg-neutral-900 rounded-2xl border border-neutral-800 p-8 hover:border-neutral-700 transition-all">
            <div className="flex flex-col items-center text-center space-y-6">
              <div className="w-16 h-16 rounded-full bg-[#BF83FC]/20 flex items-center justify-center">
                <ArrowDownTrayIcon className="w-8 h-8 text-[#BF83FC]" />
              </div>
              
              <div>
                <h3 className="text-white text-2xl font-medium mb-2">All Cheatsheets</h3>
                <p className="text-neutral-400 text-sm mb-4">
                  {totalCheatsheets.toLocaleString()} PDF cheatsheets
                </p>
              </div>

              {downloadingCheatsheets && (
                <div className="w-full space-y-2">
                  <div className="w-full bg-neutral-800 rounded-full h-2 overflow-hidden">
                    <div 
                      className="bg-[#BF83FC] h-2 rounded-full transition-all duration-300"
                      style={{ width: `${cheatsheetsProgress}%` }}
                    />
                  </div>
                  <p className="text-neutral-400 text-xs">
                    Downloading... {cheatsheetsProgress}%
                  </p>
                </div>
              )}

              <button
                onClick={handleDownloadCheatsheets}
                disabled={downloadingCheatsheets}
                className="w-full bg-[#BF83FC] text-[#291d35] rounded-lg px-6 py-3 font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ArrowDownTrayIcon className="w-5 h-5" />
                {downloadingCheatsheets ? 'Downloading...' : 'Download All Cheatsheets'}
              </button>
            </div>
          </div>
        </div>

        <div className="mt-12 text-center">
          <p className="text-neutral-500 text-sm">
            Note: Large downloads may take several minutes to complete. Please keep this page open during the download.
          </p>
        </div>
      </div>
    </div>
  )
}

