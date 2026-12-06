/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    container: {
      center: true,
      screens: {
        xl: '1024px',
      },
    },
    extend: {
      screens: {
        desk: '900px',
      },
      colors: {
        bg: 'var(--bg)',
        lowest: 'var(--lowest)',
        low: 'var(--low)',
        card: 'var(--c)',
        high: 'var(--high)',
        highest: 'var(--highest)',
        on: 'var(--on)',
        mute: 'var(--mute)',
        outline: 'var(--outline)',
        line: 'var(--line)',
        pri: 'var(--pri)',
        onpri: 'var(--on-pri)',
        pric: 'var(--pri-c)',
        onpric: 'var(--on-pri-c)',
        acc: 'var(--acc)',
        sec: 'var(--sec)',
        secc: 'var(--sec-c)',
        onsecc: 'var(--on-sec-c)',
        secline: 'var(--sec-line)',
        err: 'var(--err)',
        onerr: 'var(--on-err)',
        errc: 'var(--err-c)',
        onerrc: 'var(--on-err-c)',
        okc: 'var(--okc)',
        scrim: 'var(--scrim)',
        hdr: 'var(--hdr)',
      },
      fontFamily: {
        fh: ['Mulish', 'Instrument Sans', 'Roboto', 'system-ui', 'sans-serif'],
        fb: ['Instrument Sans', 'Roboto', 'system-ui', 'sans-serif'],
        mono: ['Source Code Pro', 'ui-monospace', 'monospace'],
      },
      keyframes: {
        enter: {
          from: { opacity: '0', transform: 'translateY(8px)' },
        },
        up: {
          from: { transform: 'translateY(40px)', opacity: '.5' },
        },
      },
      animation: {
        enter: 'enter .22s cubic-bezier(.2,0,0,1) both',
        up: 'up .22s cubic-bezier(.2,0,0,1)',
      },
    },
  },
  plugins: [],
};
