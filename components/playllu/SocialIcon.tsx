const PATHS = {
  instagram: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="4.5" />
      <circle cx="12" cy="12" r="3.6" />
      <path d="M16.6 7.4h.01" />
    </>
  ),
  whatsapp: (
    <>
      <path d="M4.6 19.4l1-3.6a7.8 7.8 0 1 1 2.7 2.7z" />
      <path d="M9.3 8.9c-.4 2.9 2.9 6.2 5.8 5.8l.5-1.5-1.8-.9-.8.8c-1-.4-1.8-1.2-2.2-2.2l.8-.8-.9-1.8z" />
    </>
  ),
  telegram: <path d="M4 11.6L20 5l-2.6 14-5-3.8-2.6 2.6-.3-4.6L17 7.6l-10 5.6z" />,
} as const;

export type Social = keyof typeof PATHS;

export function SocialIcon({ name, className = "h-5 w-5" }: { name: Social; className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      {PATHS[name]}
    </svg>
  );
}
