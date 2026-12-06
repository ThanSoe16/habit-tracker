'use client';

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { Box, Button, Callout, Card, Flex, Heading, Text } from '@radix-ui/themes';
import type { Session } from '@supabase/supabase-js';
import { configured, supabase } from '@/lib/supabase/client';
import {
  AdminSetupError,
  createAdminService,
  type AdminService,
} from '@/features/admin/services/api';
import { adminKeys } from '@/features/admin/services/query-keys';
import { LoginForm } from './login-form';
import { AdminShell } from './admin-shell';

type AdminContextValue = { userId: string; service: AdminService };
const AdminContext = createContext<AdminContextValue | null>(null);
export function useAdmin() {
  const value = useContext(AdminContext);
  if (!value) throw new Error('Administrator session is required.');
  return value;
}

export function AdminProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ ready: boolean; session: Session | null; error: boolean }>({
    ready: false,
    session: null,
    error: false,
  });
  useEffect(() => {
    if (!configured) return;
    let active = true;
    let revision = 0;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      revision++;
      if (active) setState({ ready: true, session, error: false });
    });
    const initial = revision;
    void supabase.auth.getSession().then(({ data, error }) => {
      if (active && initial === revision)
        setState({ ready: true, session: data.session, error: Boolean(error) });
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);
  if (!configured)
    return (
      <AccessCard title="Set up your admin portal">
        <Text as="p">
          Configure this app’s public Supabase URL and publishable key in{' '}
          <code>apps/admin/.env.local</code>, then restart the app.
        </Text>
        <Text as="p" color="gray">
          Follow apps/admin/README.md to install the backend and provision your first administrator.
        </Text>
      </AccessCard>
    );
  if (!state.ready)
    return (
      <AccessCard title="Opening your workspace">
        <Text>Checking your session…</Text>
      </AccessCard>
    );
  if (state.error)
    return (
      <AccessCard title="Session unavailable">
        <Text>Refresh the page to try again.</Text>
      </AccessCard>
    );
  if (!state.session)
    return (
      <AccessCard title="Welcome back">
        <Text as="p" color="gray">
          Sign in with your administrator account.
        </Text>
        <LoginForm />
      </AccessCard>
    );
  return (
    <SessionProvider key={state.session.user.id} session={state.session}>
      {children}
    </SessionProvider>
  );
}

function SessionProvider({ session, children }: { session: Session; children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: false, staleTime: 15_000 },
          mutations: { retry: false },
        },
      }),
  );
  const value = useMemo(
    () => ({ userId: session.user.id, service: createAdminService(supabase, session.user.id) }),
    [session.user.id],
  );
  useEffect(
    () => () => {
      void client.cancelQueries();
      client.clear();
    },
    [client],
  );
  // The cache and all forms are discarded on identity changes. Late reads only
  // populate the old cache, which is no longer available to another session.
  return (
    <QueryClientProvider client={client}>
      <AdminContext.Provider value={value}>
        <AccessGate email={session.user.email ?? session.user.id}>{children}</AccessGate>
      </AdminContext.Provider>
    </QueryClientProvider>
  );
}

function AccessGate({ email, children }: { email: string; children: ReactNode }) {
  const { userId, service } = useAdmin();
  const query = useQuery({
    queryKey: adminKeys.access(userId),
    queryFn: ({ signal }) => service.access(signal),
    refetchInterval: 30_000,
  });
  if (query.isPending)
    return (
      <AccessCard title="Verifying access">
        <Text>Checking administrator membership…</Text>
      </AccessCard>
    );
  if (query.error instanceof AdminSetupError)
    return (
      <AccessCard title="Admin backend setup required">
        <Text as="p">
          You are signed in, but the admin database setup is missing in this Supabase project. Ask
          your database operator to apply the admin portal migration and grant your account
          administrator membership.
        </Text>
        <Button onClick={() => void query.refetch()} disabled={query.isFetching}>
          {query.isFetching ? 'Checking setup…' : 'Check setup again'}
        </Button>
        <SignOutButton />
      </AccessCard>
    );
  if (query.isError || !query.data)
    return (
      <AccessCard
        title={query.isError ? 'Unable to verify access' : 'Administrator access required'}
      >
        <Text as="p">
          {query.isError
            ? 'We could not verify your access. Try again.'
            : 'This account does not have access to the admin portal. Ask your database operator to grant membership.'}
        </Text>
        {query.isError && (
          <Button onClick={() => void query.refetch()} disabled={query.isFetching}>
            Retry
          </Button>
        )}
        <SignOutButton />
      </AccessCard>
    );
  return <AdminShell email={email}>{children}</AdminShell>;
}

export function SignOutButton() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  return (
    <Flex direction="column" gap="2">
      <Button
        variant="soft"
        color="gray"
        disabled={pending}
        onClick={async () => {
          setPending(true);
          setError(false);
          const result = await supabase.auth.signOut({ scope: 'local' });
          if (result.error) {
            setError(true);
            setPending(false);
          }
        }}
      >
        {pending ? 'Signing out…' : 'Sign out'}
      </Button>
      {error && (
        <Text role="alert" size="2">
          Could not sign out. Try again.
        </Text>
      )}
    </Flex>
  );
}

function AccessCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Flex className="access-screen" align="center" justify="center" p="5">
      <Box width="100%" maxWidth="440px">
        <Text className="eyebrow" as="p" mb="4">
          HABIT TRACKER / ADMIN
        </Text>
        <Card size="4">
          <Flex direction="column" gap="4">
            <Heading size="6">{title}</Heading>
            {children}
          </Flex>
        </Card>
        <Callout.Root mt="4" color="gray" size="1">
          <Callout.Text>Access is restricted to authorized administrators.</Callout.Text>
        </Callout.Root>
      </Box>
    </Flex>
  );
}
