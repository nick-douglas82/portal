import { defineConfig } from '@hey-api/openapi-ts'

export default defineConfig({
  input: 'src/api/openapi.json',
  output: {
    path: 'src/api/generated',
    clean: true,
  },
  plugins: ['@hey-api/typescript'],
})
