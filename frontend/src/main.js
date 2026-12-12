import { createApp } from 'vue'
import './style.css'
import App from './App.vue'

import 'vuetify/styles'
import { createVuetify } from 'vuetify'
import { aliases, mdi } from 'vuetify/iconsets/mdi-svg'

const vuetify = createVuetify({
    // keep the Vuetify 3 breakpoints (v4 lowered md/lg/xl/xxl); polaroid sizes depend on them
    display: {
        thresholds: {
            md: 960,
            lg: 1280,
            xl: 1920,
            xxl: 2560,
        },
    },
    theme: {
        defaultTheme: 'dark'
    },
    icons: {
        defaultSet: 'mdi',
        aliases,
        sets: {
            mdi,
        },
    },
})

createApp(App).use(vuetify).mount('#app')
