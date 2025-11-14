import { Link } from 'react-router-dom'

export default function SubjectCard({ subjectItem }) {
  const subjectSlug = subjectItem.subject
  const imageUrl = subjectItem.coverImage
  const formattedName = subjectSlug
    .replace(/^ib-/, '')
    .replace(/-/g, ' ')
    .replace(/\b\w/g, l => l.toUpperCase())
  
  const topicCount = subjectItem.topics ? subjectItem.topics.length : 0

  return (
    <Link
      aria-label={formattedName}
      className="group relative isolate block w-full max-w-[300px] sm:max-w-[320px] lg:max-w-[280px] xl:max-w-[300px] cursor-pointer snap-center overflow-visible rounded-2xl p-3 sm:p-4 transition-all"
      to={`/ib/${subjectSlug}`}
    >
      <img
        alt={formattedName}
        className="absolute inset-0 h-full w-full object-cover opacity-30 blur-2xl saturate-200 transition-opacity group-hover:opacity-50 dark:brightness-150 dark:saturate-100 rounded-2xl"
        src={imageUrl}
      />
      <div
        className="relative overflow-visible transition-transform"
        style={{ perspective: '1500px', perspectiveOrigin: 'left center' }}
      >
        <div
          className="relative aspect-[3/4] w-full transition-all duration-700 ease-in-out group-hover:scale-[100.5%] @[120px]:group-hover:scale-[101%] @[160px]:group-hover:scale-[101.5%] @[200px]:group-hover:scale-[102%] group-active:scale-100! group-hover:[transform:rotateY(-30deg)]"
          style={{ transformStyle: 'preserve-3d' }}
        >
          <div
            className="absolute inset-0 rounded-xl border-none shadow-xl"
            style={{ transform: 'translateZ(20px)', backfaceVisibility: 'hidden', zIndex: 30 }}
          >
            <div className="relative h-full w-full overflow-hidden rounded-xl">
              <img
                alt={formattedName}
                className="-z-10 h-full w-full object-cover"
                src={imageUrl}
              />
              <div className="absolute inset-0 rounded-xl border-2 @[120px]:border-[3px] @[160px]:border-4 border-white transition-all group-hover:border-white/30 dark:border-white/30" />
            </div>
          </div>
          <div
            className="absolute rounded-xl border border-gray-200 bg-white"
            style={{ inset: '1px', transform: 'translateZ(18px)', zIndex: 29 }}
          />
          <div
            className="absolute rounded-xl border border-gray-200 bg-white"
            style={{ inset: '2px 1.25px 2px 2px', transform: 'translateZ(12px)', zIndex: 28 }}
          />
          <div
            className="absolute rounded-xl border border-gray-200 bg-white"
            style={{ inset: '3px 0.75px 3px 3px', transform: 'translateZ(6px)', zIndex: 27 }}
          />
          <div
            className="absolute rounded-xl border border-gray-200 bg-white"
            style={{ inset: '4px 0.5px 4px 4px', transform: 'translateZ(0px)', zIndex: 26 }}
          />
          <div
            className="absolute rounded-xl border border-gray-200 bg-white"
            style={{ inset: '5px 0.25px 5px 5px', transform: 'translateZ(-6px)', zIndex: 25 }}
          />
          <div
            className="absolute overflow-hidden rounded-xl"
            style={{ inset: '7px 6px 7px 7px', transform: 'translateZ(-27.5862px)', zIndex: 10 }}
          >
            <img
              alt={formattedName}
              className="absolute inset-0 h-full w-full object-cover blur-2xl brightness-50 dark:brightness-200"
              src={imageUrl}
            />
            <div className="absolute inset-0" />
          </div>
        </div>
      </div>
    </Link>
  )
}

