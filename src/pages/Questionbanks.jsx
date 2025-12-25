import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader.jsx'
import questionbankData from '../questionbank_info.json'

export default function Questionbanks() {
  const subjects = questionbankData.subjects || []

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <PageHeader />
      
      <h1 className="mb-8 text-neutral-100 text-4xl font-medium tracking-tight">All Subject Questionbanks</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {subjects.map((subjectItem) => {
          const subjectSlug = subjectItem.subject
          const formattedName = subjectItem.formattedName
          
          const topicCount = subjectItem.topics ? subjectItem.topics.length : 0

          return (
            <Link
              key={subjectSlug}
              to={`/questionbank/${subjectSlug}`}
              className="block py-4 px-6 no-underline text-inherit hover:bg-neutral-900 rounded-2xl hover:scale-[1.01] transition-all duration-200 active:scale-[0.99] border border-neutral-800 bg-neutral-950/50"
            >
              <h2 className="m-0 mb-2 text-xl text-neutral-100 font-medium">
                {formattedName}
              </h2>
              <p className="m-0 text-neutral-400 text-sm">
                {topicCount} {topicCount === 1 ? 'topic' : 'topics'}
              </p>
            </Link>
          )
        })}
      </div>
    </div>
  )
}