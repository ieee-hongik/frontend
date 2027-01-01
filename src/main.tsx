import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import '@fontsource-variable/noto-sans-kr'
import '@fontsource/inter/latin-400.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import App from './App.tsx'
import './index.css'

const queryClient = new QueryClient()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
      {import.meta.env.DEV &&
        new URLSearchParams(window.location.search).has('query-devtools') && (
          <ReactQueryDevtools initialIsOpen={false} />
        )}
    </QueryClientProvider>
  </StrictMode>,
)
