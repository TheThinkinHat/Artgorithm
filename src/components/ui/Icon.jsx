const PATHS = {
  patterns: (
    <>
      <path d="M4 12c2.4-5.3 5.2-8 8-8s5.6 2.7 8 8c-2.4 5.3-5.2 8-8 8s-5.6-2.7-8-8Z" />
      <path d="M8 12c1.2-2.7 2.5-4 4-4s2.8 1.3 4 4c-1.2 2.7-2.5 4-4 4s-2.8-1.3-4-4Z" />
    </>
  ),
  presets: (
    <>
      <rect x="4" y="4" width="13" height="13" rx="2" />
      <path d="M8 20h10a2 2 0 0 0 2-2V8M8 8h5m-5 4h5m-5 4h3" />
    </>
  ),
  spiral: (
    <path d="M12 12c-1.6 0-2.8-1.2-2.8-2.8S10.4 6.4 12 6.4s2.8 1.2 2.8 2.8c0 3-2.4 5.4-5.4 5.4S4 12.2 4 9.2A8 8 0 0 1 12 1.5c5.8 0 10.5 4.7 10.5 10.5" />
  ),
  waves: (
    <>
      <path d="M3 8c2.3 0 2.3-3 4.6-3s2.3 3 4.6 3 2.3-3 4.6-3 2.3 3 4.6 3" />
      <path d="M3 16c2.3 0 2.3-3 4.6-3s2.3 3 4.6 3 2.3-3 4.6-3 2.3 3 4.6 3" />
      <path d="M3 21h18" />
    </>
  ),
  geometric: (
    <>
      <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" />
      <path d="m4.5 7.8 7.5 4.4 7.5-4.4M12 12.2V21" />
    </>
  ),
  mandala: (
    <>
      <circle cx="12" cy="12" r="2" />
      <circle cx="12" cy="12" r="6" />
      <path d="M12 2.5c1.7 2 2.5 3.2 2.5 4.2M21.5 12c-2 1.7-3.2 2.5-4.2 2.5M12 21.5c-1.7-2-2.5-3.2-2.5-4.2M2.5 12c2-1.7 3.2-2.5 4.2-2.5" />
      <path d="M5.3 5.3c2.6.1 4.1.5 4.8 1.2m8.6-1.2c-.1 2.6-.5 4.1-1.2 4.8m1.2 8.6c-2.6-.1-4.1-.5-4.8-1.2m-8.6 1.2c.1-2.6.5-4.1 1.2-4.8" />
    </>
  ),
  particles: (
    <>
      <circle cx="6" cy="7" r="1.5" />
      <circle cx="12" cy="4" r="1.5" />
      <circle cx="18" cy="8" r="1.5" />
      <circle cx="8" cy="15" r="1.5" />
      <circle cx="15" cy="17" r="1.5" />
      <circle cx="5" cy="20" r="1" />
    </>
  ),
  flowField: (
    <>
      <path d="M3 7c3.5 0 3.5 10 7 10s3.5-10 7-10 3.5 10 7 10" />
      <path d="M3 13c2 0 2-5 4-5s2 5 4 5m2 0c2 0 2-5 4-5s2 5 4 5" />
    </>
  ),
  attraction: (
    <>
      <circle cx="12" cy="12" r="3" />
      <circle cx="4.5" cy="6" r="1.5" />
      <circle cx="19.5" cy="6" r="1.5" />
      <circle cx="4.5" cy="18" r="1.5" />
      <circle cx="19.5" cy="18" r="1.5" />
      <path d="m6 7 4 3m8-3-4 3m-8 7 4-3m8 3-4-3" />
    </>
  ),
  orbit: (
    <>
      <ellipse cx="12" cy="12" rx="9" ry="4.5" transform="rotate(-32 12 12)" />
      <ellipse cx="12" cy="12" rx="9" ry="4.5" transform="rotate(32 12 12)" />
      <circle cx="12" cy="12" r="1.5" />
    </>
  ),
  fractals: (
    <>
      <path d="M12 3 21 20H3L12 3Z" />
      <path d="m12 10 5 10H7l5-10Z" />
    </>
  ),
  tree: (
    <>
      <path d="M12 21V10m0 4-5-5m5 3 5-6m-5 0-3-3m3 4 4-4M7 9 4 6m13-3-2 3" />
      <path d="M8 21h8" />
    </>
  ),
  mandelbrot: (
    <>
      <path d="M12 3c-3 0-4 3-4 5s-1 4-4 4 1 4 4 4 1 5 4 5 4-3 4-5 1-4 4-4-1-4-4-4-1-5-4-5Z" />
      <circle cx="12" cy="12" r="1" />
    </>
  ),
  julia: (
    <>
      <path d="M12 3c1.7 2.8 2.4 4 4.2 4.8S20 10.3 21 12c-2.8 1.7-4 2.4-4.8 4.2S13.7 20 12 21c-1.7-2.8-2.4-4-4.2-4.8S4 13.7 3 12c2.8-1.7 4-2.4 4.8-4.2S10.3 4 12 3Z" />
      <circle cx="12" cy="12" r="2" />
    </>
  ),
  recursive: (
    <>
      <path d="m12 3 9 17H3L12 3Z" />
      <path d="m12 10 5 10H7l5-10Z" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="m19.4 15 .1.1a1.7 1.7 0 1 1-2.4 2.4l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.2a1.7 1.7 0 1 1-3.4 0v-.2a1.7 1.7 0 0 0-2.9-1.2l-.1.1a1.7 1.7 0 1 1-2.4-2.4l.1-.1a1.7 1.7 0 0 0-1.2-2.9H4a1.7 1.7 0 1 1 0-3.4h.2a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a1.7 1.7 0 1 1 2.4-2.4l.1.1a1.7 1.7 0 0 0 2.9-1.2V2.9a1.7 1.7 0 1 1 3.4 0v.2a1.7 1.7 0 0 0 2.9 1.2l.1-.1a1.7 1.7 0 1 1 2.4 2.4l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.2a1.7 1.7 0 1 1 0 3.4h-.2a1.7 1.7 0 0 0-1.2 2.9Z" />
    </>
  ),
  home: (
    <>
      <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-6v-7h-4v7H4a1 1 0 0 1-1-1V10Z" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.6 9a2.5 2.5 0 1 1 4.3 1.8c-1.1 1-1.9 1.3-1.9 2.7M12 17h.01" />
    </>
  ),
  menu: (
    <>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </>
  ),
  close: <path d="m6 6 12 12M18 6 6 18" />,
  chevronRight: <path d="m9 18 6-6-6-6" />,
  undo: <path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-2" />,
  redo: <path d="m15 14 5-5-5-5m5 5H10a6 6 0 0 0 0 12h2" />,
  random: (
    <>
      <path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />
    </>
  ),
  export: (
    <>
      <path d="M12 15V3m0 0L8 7m4-4 4 4" />
      <path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
    </>
  ),
  plus: <path d="M12 5v14m-7-7h14" />,
  minus: <path d="M5 12h14" />,
  reset: (
    <>
      <path d="M3 12a9 9 0 1 0 2.6-6.4L3 8" />
      <path d="M3 3v5h5" />
    </>
  ),
  sliders: (
    <>
      <path d="M4 21v-7m0-4V3m8 18v-9m0-4V3m8 18v-5m0-4V3" />
      <path d="M2 14h4m4-6h4m4 8h4" />
    </>
  ),
  focus: (
    <>
      <path d="M8 3H3v5m13-5h5v5M8 21H3v-5m13 5h5v-5" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  sparkle: (
    <>
      <path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" />
      <path d="m19 14 .9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9L19 14Z" />
    </>
  ),
  check: <path d="m5 12 4 4L19 6" />,
  copy: (
    <>
      <rect x="8" y="8" width="12" height="12" rx="2" />
      <path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" />
    </>
  ),
}

function Icon({ name, size = 18, className = '' }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[name]}
    </svg>
  )
}

export default Icon
