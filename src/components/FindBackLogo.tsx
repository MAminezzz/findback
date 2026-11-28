export function FindBackLogo({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="10" fill="var(--primary)" />
      <path
        d="M11 24C11 17.5 14.5 13 20.5 13C24 13 26.5 15.2 26.5 18.2C26.5 21.4 23.8 23.5 20.6 23.5H17.5"
        stroke="#FFFFFF"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M19.5 20.5L16.5 23.5L19.5 26.5"
        stroke="#FBBF24"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="11" cy="24" r="2.4" fill="#FBBF24" />
    </svg>
  );
}
