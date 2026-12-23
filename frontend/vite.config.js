import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import flowbiteReact from "flowbite-react/plugin/vite";

export default defineConfig(({ command, mode }) => {
  // A production build without the API URL would ship a broken app, so stop here
  if (command === 'build' && mode === 'production') {
    const env = loadEnv(mode, process.cwd(), 'VITE_')
    if (!env.VITE_BASE_URL && !env.VITE_API_BASE_URL) {
      throw new Error('VITE_BASE_URL is not set. Set it to your backend URL before building.')
    }
  }
  return { plugins: [react(), tailwindcss(), flowbiteReact()] }
})
