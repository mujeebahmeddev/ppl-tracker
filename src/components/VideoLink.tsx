"use client";

import { isHttpUrl } from "@/lib/video";

type Props = {
  url?: string | null;
  label?: string;
  className?: string;
};

export function VideoLink({
  url,
  label = "Watch form",
  className = "",
}: Props) {
  if (!url || !isHttpUrl(url)) return null;

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[var(--surface-2)] px-3 text-sm font-medium text-[var(--accent)] active:scale-[0.98] ${className}`}
      onClick={(e) => e.stopPropagation()}
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
        <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.5 31.5 0 0 0 0 12a31.5 31.5 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31.5 31.5 0 0 0 24 12a31.5 31.5 0 0 0-.5-5.8ZM9.8 15.5v-7l6.3 3.5-6.3 3.5Z" />
      </svg>
      {label}
    </a>
  );
}
