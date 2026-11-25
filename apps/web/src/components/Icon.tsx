import type { ReactNode } from "react";

interface IconProps {
  name:
    | "online"
    | "classroom"
    | "hybrid"
    | "instructor"
    | "institution"
    | "arrow"
    | "menu"
    | "close";
  size?: number;
}

export function Icon({ name, size = 24 }: IconProps) {
  const paths: Record<IconProps["name"], ReactNode> = {
    online: (
      <>
        <rect x="3" y="4" width="18" height="13" rx="2" />
        <path d="M8 21h8M12 17v4" />
      </>
    ),
    classroom: (
      <>
        <path d="M4 21v-7h16v7M8 14V9h8v5M12 9V5" />
        <path d="M9 4h6" />
      </>
    ),
    hybrid: (
      <>
        <circle cx="8" cy="8" r="4" />
        <rect x="13" y="11" width="8" height="6" rx="1" />
        <path d="M11 8h2M9 15l4-2" />
      </>
    ),
    instructor: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
      </>
    ),
    institution: (
      <>
        <path d="M3 10h18M5 10v8M9 10v8M15 10v8M19 10v8M3 21h18M12 3l9 5H3l9-5Z" />
      </>
    ),
    arrow: <path d="M5 12h14M14 7l5 5-5 5" />,
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
    close: <path d="M6 6l12 12M18 6 6 18" />
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}
