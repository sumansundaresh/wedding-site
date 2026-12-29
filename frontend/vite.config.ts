import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const api = process.env.API_URL ?? 'http://localhost:8080'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // While developing, pass data and login requests on to the Java app.
    proxy: { '/graphql': api, '/auth': api },
  },
})
