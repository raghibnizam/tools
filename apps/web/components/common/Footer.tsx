
import Link from 'next/link';

const TOOL_LINKS = [
  { label: 'Image Converter', path: '/tools/converter' },
  { label: 'Image Compressor', path: '/tools/compressor' },
  { label: 'Resize & Crop', path: '/tools/image-edit' },
  { label: 'Image Metadata', path: '/tools/metadata' },
  { label: 'Fancy Text Generator', path: '/tools/fancy-text' },
  { label: 'PDF Tools', path: '/tools/pdf-tools' },
  { label: 'QR Code Tools', path: '/tools/qr-tools' },
];

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white dark:border-white/10 dark:bg-[#090d18]">

      <div className="mx-auto max-w-[1440px] px-4 pb-6 pt-12 sm:px-6 lg:px-8">

        {/* Main Footer */}
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr]">

          {/* Brand */}
          <div>
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-500/20">
                <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
                  <path
                    d="M4 8h15m0 0-4-4m4 4-4 4M20 16H5m0 0 4 4m-4-4 4-4"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>

              <span className="text-xl font-extrabold tracking-tight text-slate-950 dark:text-white">
                87<span className="text-indigo-600 dark:text-violet-400">tools</span>
              </span>
            </Link>

            <p className="mt-4 max-w-sm text-sm leading-7 text-slate-500 dark:text-slate-400">
              Simple, fast and reliable online tools to make your everyday
              digital tasks easier. Convert, compress, edit and manage your
              files in one place.
            </p>

            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Fast & easy online tools
            </div>
          </div>

          {/* Tools */}
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Our Tools
            </h3>

            <ul className="mt-5 space-y-3">
              {TOOL_LINKS.map((tool) => (
                <li key={tool.path}>
                  <Link
                    href={tool.path}
                    className="text-sm text-slate-500 transition hover:text-indigo-600 dark:text-slate-400 dark:hover:text-violet-400"
                  >
                    {tool.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Quick Links
            </h3>

            <ul className="mt-5 space-y-3">
              <li>
                <Link
                  href="/"
                  className="text-sm text-slate-500 transition hover:text-indigo-600 dark:text-slate-400 dark:hover:text-violet-400"
                >
                  Home
                </Link>
              </li>

              <li>
                <Link
                  href="/tools/converter"
                  className="text-sm text-slate-500 transition hover:text-indigo-600 dark:text-slate-400 dark:hover:text-violet-400"
                >
                  Start Converting
                </Link>
              </li>

              <li>
                <Link
                  href="/tools/compressor"
                  className="text-sm text-slate-500 transition hover:text-indigo-600 dark:text-slate-400 dark:hover:text-violet-400"
                >
                  Compress Images
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Footer */}
        <div className="mt-12 flex flex-col gap-3 border-t border-slate-200 pt-6 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between">

          <p className="text-xs text-slate-500 dark:text-slate-400">
            © {new Date().getFullYear()} 87tools. All rights reserved.
          </p>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Made for simpler digital workflows.
          </p>
        </div>
      </div>
    </footer>
  );
}
