// NativeWind v4 runs on Tailwind v3, which needs this file (apps/web uses Tailwind v4 CSS config instead).
// Colours are CSS variables from global.css, so light/dark switch without `dark:` overrides.
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        background: token('background'),
        foreground: token('foreground'),
        card: { DEFAULT: token('card'), foreground: token('card-foreground') },
        primary: {
          DEFAULT: token('primary'),
          foreground: token('primary-foreground'),
        },
        secondary: {
          DEFAULT: token('secondary'),
          foreground: token('secondary-foreground'),
        },
        muted: {
          DEFAULT: token('muted'),
          foreground: token('muted-foreground'),
        },
        accent: {
          DEFAULT: token('accent'),
          foreground: token('accent-foreground'),
        },
        destructive: {
          DEFAULT: token('destructive'),
          foreground: token('destructive-foreground'),
        },
        border: token('border'),
        input: token('input'),
        ring: token('ring'),
      },
      fontFamily: {
        sans: ['Alexandria_400Regular'],
        medium: ['Alexandria_500Medium'],
        bold: ['Alexandria_700Bold'],
        mono: ['GeistMono_500Medium'],
      },
      borderRadius: {
        lg: '16px',
        md: '8px',
        sm: '6px',
      },
    },
  },
}
