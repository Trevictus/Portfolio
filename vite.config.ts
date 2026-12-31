import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const repositoryName = process.env.GITHUB_REPOSITORY?.split('/').at(-1)
const base =
  process.env.NODE_ENV !== 'production' || !repositoryName
    ? '/'
    : repositoryName.endsWith('.github.io')
      ? '/'
      : `/${repositoryName}/`

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base,
})
