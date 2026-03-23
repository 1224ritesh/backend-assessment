'use client';

import { ApolloProvider } from '../core/graphql/apollo-provider';
import { AuthProvider } from '../core/auth/auth-context';
import { ReactNode } from 'react';
import { ToastProvider } from '../lib/toast-context';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ApolloProvider>
      <AuthProvider>
        <ToastProvider>{children}</ToastProvider>
      </AuthProvider>
    </ApolloProvider>
  );
}
