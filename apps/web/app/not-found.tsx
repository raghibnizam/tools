
import Link from 'next/link';
import { Home, ArrowLeft, Search } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <main className="min-h-[75vh] flex items-center justify-center px-4 py-16 bg-[#f7f8fc] dark:bg-[#090d18]">
      <div className="w-full max-w-2xl text-center">

        {/* 404 Illustration */}
        <div className="relative mb-8">
          <div className="absolute inset-0 mx-auto h-48 w-48 rounded-full bg-indigo-500/10 blur-3xl" />

          <h1 className="relative text-[120px] sm:text-[160px] leading-none font-extrabold tracking-tighter bg-gradient-to-r from-indigo-500 via-violet-500 to-purple-500 bg-clip-text text-transparent">
            404
          </h1>

          <div className="absolute -top-2 right-[20%] h-4 w-4 rounded-full bg-violet-400 animate-pulse" />
          <div className="absolute bottom-4 left-[22%] h-3 w-3 rounded-full bg-indigo-400 animate-pulse" />
        </div>

        {/* Content */}
        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200 dark:border-indigo-500/20 bg-indigo-50 dark:bg-indigo-500/10 px-4 py-1.5 text-sm font-medium text-indigo-600 dark:text-indigo-400 mb-5">
            <Search size={14} />
            Page not found
          </span>

          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white mb-4">
            Oops! Lost in the digital space?
          </h2>

          <p className="max-w-md mx-auto text-gray-500 dark:text-gray-400 leading-7 mb-8">
            The page you're looking for doesn't exist, may have been moved,
            or is temporarily unavailable.
          </p>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 w-full sm:w-auto rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3 font-semibold text-white shadow-lg shadow-indigo-500/20 transition-all hover:-translate-y-0.5 hover:shadow-indigo-500/30"
            >
              <Home size={18} />
              Back to Home
            </Link>

            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 w-full sm:w-auto rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#111827] px-6 py-3 font-semibold text-gray-700 dark:text-gray-300 transition-all hover:border-indigo-300 dark:hover:border-indigo-500/50 hover:text-indigo-600 dark:hover:text-indigo-400"
            >
              <ArrowLeft size={18} />
              Go Back
            </Link>
          </div>
        </div>

        <p className="mt-12 text-sm text-gray-400 dark:text-gray-600">
          © 2026 87tools. All rights reserved.
        </p>
      </div>
    </main>
  );
}
