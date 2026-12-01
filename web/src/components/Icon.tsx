import type { SVGProps } from 'react'

export type IconName =
  | 'fridge'
  | 'bowl'
  | 'cart'
  | 'users'
  | 'settings'
  | 'search'
  | 'mic'
  | 'scan'
  | 'chat'
  | 'plus'
  | 'minus'
  | 'close'
  | 'arrow'
  | 'check'
  | 'clock'
  | 'flame'
  | 'shield'
  | 'trash'
  | 'edit'
  | 'leaf'
  | 'spark'
  | 'chevron'
  | 'calendar'
  | 'alert'
  | 'chart'
  | 'user'
  | 'home'
  | 'send'
  | 'camera'
  | 'book'
  | 'dots'
  | 'lock'
  | 'refresh'

interface IconProps extends SVGProps<SVGSVGElement> {
  name: IconName
  size?: number
}

export function Icon({ name, size = 20, ...props }: IconProps) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    ...props,
  }

  switch (name) {
    case 'fridge':
      return (
        <svg {...common}>
          <rect x="5" y="2.8" width="14" height="18.4" rx="2.6" />
          <path d="M5 10.2h14M8.3 6.1v2.2M8.3 13.1v3.2" />
        </svg>
      )
    case 'bowl':
      return (
        <svg {...common}>
          <path d="M3.4 11.2h17.2c-.4 4.6-3.9 7.7-8.6 7.7s-8.2-3.1-8.6-7.7Z" />
          <path d="M8.2 8.4c0-2.2 1.7-3.9 3.8-3.9s3.8 1.7 3.8 3.9" />
          <path d="M9 22h6" />
        </svg>
      )
    case 'cart':
      return (
        <svg {...common}>
          <path d="M3 4h2.1l2.3 10.1h9.9l2-7.4H6" />
          <circle cx="9.2" cy="19" r="1.2" />
          <circle cx="17.5" cy="19" r="1.2" />
        </svg>
      )
    case 'users':
      return (
        <svg {...common}>
          <circle cx="9" cy="8.3" r="3.2" />
          <path d="M3.6 20c.2-3.2 2.4-5.3 5.4-5.3s5.2 2.1 5.4 5.3" />
          <path d="M15.2 5.5a3 3 0 0 1 0 5.6M17 14.9c2.1.4 3.4 2.2 3.5 4.8" />
        </svg>
      )
    case 'settings':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.7 2.7-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-3.8v-.2a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.6 17l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.6-1H3.2v-3.8h.2a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.6 7 7.3 4.3l.1.1A1.7 1.7 0 0 0 9.3 4a1.7 1.7 0 0 0 1-1.6v-.2h3.8v.2a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v3.8h-.2a1.7 1.7 0 0 0-1.6 1Z" />
        </svg>
      )
    case 'search':
      return (
        <svg {...common}>
          <circle cx="10.8" cy="10.8" r="6.2" />
          <path d="m15.4 15.4 4.1 4.1" />
        </svg>
      )
    case 'mic':
      return (
        <svg {...common}>
          <rect x="9" y="3" width="6" height="10.5" rx="3" />
          <path d="M5.8 11.5a6.2 6.2 0 0 0 12.4 0M12 17.7V21M9 21h6" />
        </svg>
      )
    case 'scan':
      return (
        <svg {...common}>
          <path d="M8 3.5H5.5A2 2 0 0 0 3.5 5.5V8M16 3.5h2.5a2 2 0 0 1 2 2V8M20.5 16v2.5a2 2 0 0 1-2 2H16M8 20.5H5.5a2 2 0 0 1-2-2V16" />
          <path d="M7 8.2h10M7 12h10M7 15.8h6.5" />
        </svg>
      )
    case 'chat':
      return (
        <svg {...common}>
          <path d="M20.5 11.3c0 4.2-3.8 7.6-8.5 7.6-1 0-2-.2-2.8-.5L4 20.5l1.3-4.2a7 7 0 0 1-1.8-4.9C3.5 7.1 7.3 3.7 12 3.7s8.5 3.4 8.5 7.6Z" />
          <path d="M8.2 11.3h.1M12 11.3h.1M15.8 11.3h.1" />
        </svg>
      )
    case 'plus':
      return (
        <svg {...common}>
          <path d="M12 5v14M5 12h14" />
        </svg>
      )
    case 'minus':
      return (
        <svg {...common}>
          <path d="M5 12h14" />
        </svg>
      )
    case 'close':
      return (
        <svg {...common}>
          <path d="m6 6 12 12M18 6 6 18" />
        </svg>
      )
    case 'arrow':
      return (
        <svg {...common}>
          <path d="M4.5 12h15M13.5 6l6 6-6 6" />
        </svg>
      )
    case 'check':
      return (
        <svg {...common}>
          <path d="m4.5 12.5 4.8 4.8L19.8 6.8" />
        </svg>
      )
    case 'clock':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 7.4V12l3.2 2" />
        </svg>
      )
    case 'flame':
      return (
        <svg {...common}>
          <path d="M13.7 3.5c.6 3.6-1.5 4.9-2.8 6.5-1 1.2-1.6 2.3-1.6 3.6a2.8 2.8 0 0 0 5.7.2c0-1.1-.5-2.1-1.1-3 3 1.4 4.8 3.7 4.8 6.4A7.7 7.7 0 0 1 4.9 17c0-5.2 4.8-7 8.8-13.5Z" />
        </svg>
      )
    case 'shield':
      return (
        <svg {...common}>
          <path d="M12 3.2 19 6v5.2c0 4.5-2.8 8-7 9.6-4.2-1.6-7-5.1-7-9.6V6l7-2.8Z" />
          <path d="m8.8 12.1 2.1 2.1 4.3-4.3" />
        </svg>
      )
    case 'trash':
      return (
        <svg {...common}>
          <path d="M4.5 7h15M9.2 3.8h5.6M7 7l.7 12.3a1.8 1.8 0 0 0 1.8 1.7h5a1.8 1.8 0 0 0 1.8-1.7L17 7M10 11v6M14 11v6" />
        </svg>
      )
    case 'edit':
      return (
        <svg {...common}>
          <path d="M4 20h4.2L19.4 8.8a2.3 2.3 0 0 0 0-3.2l-1-1a2.3 2.3 0 0 0-3.2 0L4 15.8V20Z" />
          <path d="m13.8 6.2 4 4" />
        </svg>
      )
    case 'leaf':
      return (
        <svg {...common}>
          <path d="M20.5 4.2C10.5 5.2 5.2 9.4 5.2 16.2c0 1.5.5 2.8 1.2 3.8C12 19.8 19.5 16.1 20.5 4.2Z" />
          <path d="M4.5 21c1.5-5.5 4.7-9 9.8-11.4" />
        </svg>
      )
    case 'spark':
      return (
        <svg {...common}>
          <path d="m12 3 1.6 5.4L19 10l-5.4 1.6L12 17l-1.6-5.4L5 10l5.4-1.6L12 3Z" />
          <path d="m19 16 .7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7L19 16Z" />
        </svg>
      )
    case 'chevron':
      return (
        <svg {...common}>
          <path d="m7 9.5 5 5 5-5" />
        </svg>
      )
    case 'calendar':
      return (
        <svg {...common}>
          <rect x="3.8" y="5.2" width="16.4" height="15" rx="2" />
          <path d="M7.5 3.2v4M16.5 3.2v4M3.8 9.6h16.4" />
        </svg>
      )
    case 'alert':
      return (
        <svg {...common}>
          <path d="M12 3.6 21 20H3L12 3.6Z" />
          <path d="M12 9.2v4.4M12 17.1h.1" />
        </svg>
      )
    case 'chart':
      return (
        <svg {...common}>
          <path d="M4 20V4M4 20h16" />
          <path d="M8 16v-4M12.5 16V7M17 16v-7" />
        </svg>
      )
    case 'user':
      return (
        <svg {...common}>
          <circle cx="12" cy="8.2" r="3.4" />
          <path d="M5.3 20c.3-3.5 2.8-5.8 6.7-5.8s6.4 2.3 6.7 5.8" />
        </svg>
      )
    case 'home':
      return (
        <svg {...common}>
          <path d="m3.5 10.8 8.5-7 8.5 7V20a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1v-9.2Z" />
          <path d="M9.2 21v-6.4h5.6V21" />
        </svg>
      )
    case 'send':
      return (
        <svg {...common}>
          <path d="m21 3-7.2 18-3.4-7.4L3 10.2 21 3Z" />
          <path d="M10.4 13.6 21 3" />
        </svg>
      )
    case 'camera':
      return (
        <svg {...common}>
          <path d="M4 7.5h3l1.3-2h7.4l1.3 2h3a1 1 0 0 1 1 1v9.8a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8.5a1 1 0 0 1 1-1Z" />
          <circle cx="12" cy="13" r="3.5" />
        </svg>
      )
    case 'book':
      return (
        <svg {...common}>
          <path d="M4 4.5h6.2A2.8 2.8 0 0 1 13 7.3V20a2.8 2.8 0 0 0-2.8-2.8H4V4.5ZM20 4.5h-4.2A2.8 2.8 0 0 0 13 7.3V20a2.8 2.8 0 0 1 2.8-2.8H20V4.5Z" />
        </svg>
      )
    case 'dots':
      return (
        <svg {...common}>
          <circle cx="5" cy="12" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="19" cy="12" r="1.2" fill="currentColor" stroke="none" />
        </svg>
      )
    case 'lock':
      return (
        <svg {...common}>
          <rect x="4.8" y="10" width="14.4" height="10.5" rx="2" />
          <path d="M8.2 10V7.4a3.8 3.8 0 0 1 7.6 0V10" />
        </svg>
      )
    case 'refresh':
      return (
        <svg {...common}>
          <path d="M20 7v5h-5M4 17v-5h5" />
          <path d="M6.1 8.2A7.3 7.3 0 0 1 19.6 12M4.4 12a7.3 7.3 0 0 0 13.5 3.8" />
        </svg>
      )
    default:
      return null
  }
}
