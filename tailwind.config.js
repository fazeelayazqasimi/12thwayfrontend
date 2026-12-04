/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#800000',
        'primary-dark': '#5C0000',
        'primary-light': '#F5EAEA',
        ink: '#1F2937',
        muted: '#6B7280',
        line: '#E5E7EB',
        surface: '#FFFFFF',
        subtle: '#FBF7F7',
        success: '#15803D',
        warning: '#B45309',
        danger: '#B91C1C',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'Arial', 'sans-serif'],
      },
      fontSize: {
        page: ['22px', { lineHeight: '30px', fontWeight: '600' }],
        section: ['15px', { lineHeight: '22px', fontWeight: '600' }],
        th: ['12px', { lineHeight: '16px', fontWeight: '500' }],
        body: ['13px', { lineHeight: '20px' }],
        label: ['12px', { lineHeight: '16px' }],
        meta: ['12px', { lineHeight: '16px' }],
      },
      borderRadius: {
        DEFAULT: '4px',
      },
      boxShadow: {
        none: 'none',
      },
    },
  },
  plugins: [],
};
