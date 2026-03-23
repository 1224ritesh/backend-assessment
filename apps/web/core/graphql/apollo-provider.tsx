'use client';

import { ApolloClient, InMemoryCache, createHttpLink } from '@apollo/client/core';
import { ApolloProvider as BaseApolloProvider } from '@apollo/client/react';
import { ReactNode, useMemo } from 'react';

const GRAPHQL_URL = '/api/graphql';

function makeClient() {
  const httpLink = createHttpLink({ uri: GRAPHQL_URL, credentials: 'same-origin' });

  return new ApolloClient({
    link: httpLink,
    cache: new InMemoryCache(),
    defaultOptions: {
      watchQuery: { fetchPolicy: 'cache-and-network' },
    },
  });
}

export function ApolloProvider({ children }: { children: ReactNode }) {
  const client = useMemo(() => makeClient(), []);
  return <BaseApolloProvider client={client}>{children}</BaseApolloProvider>;
}
