/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        daun: '#2E9E5B',
        'daun-gelap': '#227C46',
        'daun-muda': '#DFF5E6',
        cabai: '#E0452B',
        'cabai-muda': '#FDE8E4',
        kunyit: '#F5B700',
        'kunyit-muda': '#FEF6D8',
        wortel: '#FF8A3D',
        'wortel-muda': '#FFF0E5',
        tanah: '#3B2F2A',
        'tanah-muda': '#6E5D55',
        krem: '#FFF8EC',
        'krem-gelap': '#F5EAD6',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        price: ['"Space Grotesk"', '"Plus Jakarta Sans"', 'sans-serif'],
      },
      borderRadius: {
        card: '20px',
        pill: '999px',
      },
      boxShadow: {
        daun: '0 8px 24px -6px rgba(46, 158, 91, 0.14), 0 2px 6px -1px rgba(59, 47, 42, 0.06)',
        'daun-lg': '0 14px 36px -8px rgba(46, 158, 91, 0.22), 0 4px 12px -2px rgba(59, 47, 42, 0.08)',
        wortel: '0 8px 24px -6px rgba(255, 138, 61, 0.22)',
      },
    },
  },
  plugins: [],
};
