import SubjectCard from '../components/SubjectCard.jsx'
import PageHeader from '../components/PageHeader.jsx'
import fullData from '../full.json'

export default function Home() {
  const subjects = fullData.subjects || []

  return (
    <div className="p-8 md:p-12 lg:p-16 max-w-7xl mx-auto">
      <PageHeader />
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-0 sm:gap-8 lg:gap-10 justify-items-center items-start">
        {subjects.map((subjectItem) => (
          <SubjectCard key={subjectItem.subject} subjectItem={subjectItem} />
        ))}
      </div>
    </div>
  )
}
