'use client';

import { ReactNode, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { CmsProvider } from '@/providers/CmsProvider';

interface ProvidersProps {
  children: ReactNode;
}

export function Providers({ children }: ProvidersProps) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000, // 1 minute
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <CmsProvider>
        {children}
      </CmsProvider>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: 'var(--vv-ink)',
            color: 'var(--vv-on-primary)',
          },
          success: {
            style: {
              background: 'var(--vv-success)',
            },
          },
          error: {
            style: {
              background: 'var(--vv-error)',
            },
          },
        }}
      />
    </QueryClientProvider>
  );
}
