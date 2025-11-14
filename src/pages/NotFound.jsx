import { Link, useNavigate } from 'react-router-dom'

export default function NotFound({ message = "404 Error. This page does not exist" }) {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen flex items-center justify-center p-8">
      <div className="flex flex-col items-center justify-center">
        <img
          alt="Jojo 404"
          width="474"
          height="404"
          decoding="async"
          className="h-auto w-64 max-w-full sm:w-80 lg:w-96 xl:w-[474px] mb-12"
          src="https://www.revisiondojo.com/images/jojo/jojo-slip.svg"
          style={{ color: 'transparent' }}
        />
        <p className="text-white text-xl sm:text-4xl text-center mb-7">
          {message}
        </p>
        <div className="flex flex-col gap-3 sm:flex-row sm:gap-4">
          <Link
            to="/"
            className="inline-flex items-center justify-center ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50 bg-[#3ABFF8] text-gray-900 focus-visible:ring-white/50 w-full rounded-2xl px-4 py-3 font-semibold text-base sm:w-auto hover:bg-[#3ABFF8]/80 cursor-pointer"
          >
            Go to Homepage
          </Link>
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center justify-center ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50 ring-2 ring-inset text-gray-300 ring-white/10 hover:bg-white/10 hover:text-white focus-visible:ring-white/25 w-full rounded-2xl px-4 py-3 font-semibold text-base sm:w-auto cursor-pointer"
          >
            Go Back
          </button>
        </div>
      </div>
    </div>
  )
}