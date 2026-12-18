// Design token "Ivory & Deep Pine Gold" (dari Stitch). Dimuat setelah Tailwind CDN.
tailwind.config = {
  theme: {
    extend: {
      colors: {
        'primary': '#123524', 'on-primary': '#FFFFFF', 'primary-container': '#1C4B34', 'on-primary-container': '#D2E8D8',
        'secondary': '#9A6B21', 'on-secondary': '#FFFFFF', 'secondary-container': '#FBF3E4', 'on-secondary-container': '#5C3D0A',
        'success': '#15803D', 'success-container': '#DCFCE7', 'on-success-container': '#14532D',
        'warning': '#B45309', 'warning-container': '#FEF3C7', 'on-warning-container': '#78350F',
        'error': '#BA1A1A', 'error-container': '#FFDAD6', 'on-error-container': '#93000A',
        'surface': '#FAF8F5', 'surface-container-lowest': '#FFFFFF', 'surface-container-low': '#F3F0EA',
        'surface-container': '#EAE6DD', 'surface-container-high': '#E3DFD5',
        'on-surface': '#1A1917', 'on-surface-variant': '#4A4740', 'outline': '#757168', 'outline-variant': '#CFCAC0',
      },
      borderRadius: { 'sm': '6px', 'DEFAULT': '8px', 'md': '10px', 'lg': '12px', 'xl': '16px', 'full': '9999px' },
      spacing: { 'gutter-xs': '4px', 'gutter-sm': '8px', 'gutter-md': '16px', 'gutter-lg': '24px', 'gutter-xl': '32px', 'section': '32px' },
      fontFamily: {
        'headline': ['"Fraunces"', 'serif'], 'body': ['"Plus Jakarta Sans"', 'sans-serif'], 'mono': ['"JetBrains Mono"', 'monospace'],
      },
      fontSize: {
        'display-lg': ['36px', { lineHeight: '42px', letterSpacing: '-0.5px', fontWeight: '600' }],
        'headline-lg': ['28px', { lineHeight: '34px', letterSpacing: '-0.25px', fontWeight: '600' }],
        'headline-md': ['22px', { lineHeight: '28px', letterSpacing: '-0.2px', fontWeight: '700' }],
        'title-lg': ['18px', { lineHeight: '24px', letterSpacing: '-0.1px', fontWeight: '600' }],
        'title-md': ['16px', { lineHeight: '22px', fontWeight: '600' }],
        'body-md': ['14px', { lineHeight: '20px' }],
        'body-sm': ['12px', { lineHeight: '16px', letterSpacing: '0.1px' }],
        'label-lg': ['14px', { lineHeight: '20px', fontWeight: '600' }],
        'label-md': ['12px', { lineHeight: '16px', letterSpacing: '0.2px', fontWeight: '600' }],
        'mono-md': ['13px', { lineHeight: '18px', fontWeight: '500' }],
      },
    },
  },
};
