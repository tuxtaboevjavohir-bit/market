/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#FBF8F2',      // фон (кремовый из логотипа)
        ink: '#17302A',        // основной текст
        basil: { DEFAULT: '#2F6F61', deep: '#1F4A41', soft: '#E3EEEA' }, // бренд: зелёный из логотипа Gulmar
        lime: '#E8795B',       // акцент действий: коралловый из логотипа
        peach: '#F6B49A',      // коралловый на тёмном фоне
        cream: '#F7F1E5',      // кремовый из логотипа
        tomato: '#EE4B2B',     // скидки
        muted: '#5F6E69',
        line: '#E7E6DE',
      },
      fontFamily: {
        display: ['Unbounded', 'system-ui', 'sans-serif'],
        sans: ['Onest', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(19,38,28,.04), 0 8px 24px -12px rgba(19,38,28,.18)',
        lift: '0 2px 4px rgba(19,38,28,.05), 0 24px 48px -20px rgba(19,38,28,.35)',
      },
      keyframes: {
        pop: { '0%': { transform: 'scale(1)' }, '40%': { transform: 'scale(1.25)' }, '100%': { transform: 'scale(1)' } },
        rise: { from: { opacity: 0, transform: 'translateY(12px)' }, to: { opacity: 1, transform: 'none' } },
        slidein: { from: { transform: 'translateX(100%)' }, to: { transform: 'none' } },
        sheet: { from: { transform: 'translateY(100%)' }, to: { transform: 'none' } },
        fade: { from: { opacity: 0 }, to: { opacity: 1 } },
        shimmer: { '100%': { transform: 'translateX(100%)' } },
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-10px)' } },
      },
      animation: {
        pop: 'pop .35s ease', rise: 'rise .45s cubic-bezier(.2,.8,.2,1) both',
        slidein: 'slidein .38s cubic-bezier(.2,.8,.2,1)', sheet: 'sheet .38s cubic-bezier(.2,.8,.2,1)',
        fade: 'fade .25s ease', float: 'float 6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
