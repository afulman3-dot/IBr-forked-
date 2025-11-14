import { Link } from 'react-router-dom'

export default function CheatsheetPreview({ cheatsheet }) {
  const { id, title, subjectTitle, thumbnailUrl, isPremium } = cheatsheet

  return (
    <div className="w-[150px] md:w-[200px] shrink-0">
      <div className="group space-y-4">
        <div className="relative space-y-6">
          <Link to={`/cheatsheets/${id}`}>
            <div className="relative isolate block w-full cursor-pointer overflow-hidden rounded-2xl border-2 border-neutral-800 bg-neutral-900 p-3 md:p-6">
              {!isPremium ? (
                <div className="absolute top-2 right-2 z-10 inline-flex rounded-xl bg-[#3abff8] px-2.5 py-1.5 font-semibold text-[#122731] text-sm leading-4 tracking-wide backdrop-blur">
                  FREE
                </div>
              ) : (
                <div className="absolute top-2 right-2 z-10 inline-flex rounded-xl bg-[#BF83FC] px-2.5 py-1.5 font-semibold text-[#291d35] text-sm leading-4 tracking-wide backdrop-blur">
                  LEAKED
                </div>
              )}
              <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-white shadow-xl ring-2 ring-neutral-800 transition-all group-hover:scale-105">
                <img
                  alt={`${title} - PDF cheatsheet preview`}
                  loading="lazy"
                  decoding="async"
                  className="object-cover w-full h-full"
                  src={thumbnailUrl}
                />
              </div>
            </div>
          </Link>
          <div className="mt-4 space-y-4 px-2">
            <Link to={`/cheatsheets/${id}`}>
              <h4 className="truncate-3 font-medium text-lg leading-tight text-white hover:text-[#3abff8] transition-colors">
                {title}
              </h4>
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}