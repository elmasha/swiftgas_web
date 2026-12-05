import 'dotenv/config' // 👈 Add this line at the very top
export default {
  ssr: false,


  head: {
    titleTemplate: '%s ',
    title: 'SwiftGas',
    htmlAttrs: { lang: 'en' },
    meta: [
      { charset: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { hid: 'description', name: 'description', content: 'Order cooking gas delivered to your door in Kenya.' },
      { name: 'format-detection', content: 'telephone=no' }
    ],
    link: [{ rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' }]
  },

  css: [],

  plugins: [
    '@/plugins/firebase.client.js',
    '@/plugins/axios-jwt.js',
    '@/plugins/chart.js'
  ],

  router: {
    // middleware: ['auth-guard'] 
  },

   env: {
    API_BASE_URL: process.env.API_BASE_URL || 'https://swiftgasserve-8883698e.up.railway.app/api',
    // 👇 This is now safe. GitHub won't block it because it's not a hardcoded token.
    MAPBOX_ACCESS_TOKEN: process.env.MAPBOX_ACCESS_TOKEN
  },
  
  components: true,

  googleFonts: {
    download: true,
    families: { Lato: true },
    display: 'Lato'
  },

  buildModules: [
    '@nuxtjs/vuetify',
    '@nuxtjs/google-fonts',
    '@nuxtjs/moment',
    '@nuxtjs/dayjs'
  ],

  moment: { timezone: false },

  modules: [
    '@nuxtjs/axios',
    '@nuxtjs/dayjs'
  ],

  axios: {
    // FIXED: Pointing to your working link + /api
    baseURL: process.env.API_BASE_URL || 'https://swiftgasserve-8883698e.up.railway.app/api',
    credentials: false
  },

  vuetify: {
    customVariables: ['~/assets/variables.scss'],
    theme: {
      dark: false,
      themes: {
        light: {
          primary:    '#F97316',
          accent:     '#EA580C',
          secondary:  '#1E293B',
          info:       '#3B82F6',
          warning:    '#F59E0B',
          error:      '#EF4444',
          success:    '#10B981',
          background: '#F8FAFC'
        },
        dark: {
          primary:    '#F97316',
          accent:     '#EA580C',
          secondary:  '#0F172A',
          info:       '#3B82F6',
          warning:    '#F59E0B',
          error:      '#EF4444',
          success:    '#10B981',
          background: '#0F172A'
        }
      }
    }
  },

  build: {
    transpile: [
      'firebase',
      '@firebase'
    ]
  }
}