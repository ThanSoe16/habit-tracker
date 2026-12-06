'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button, Flex, Text, TextField } from '@radix-ui/themes';
import { supabase } from '@/lib/supabase/client';

const schema = z.object({
  email: z.string().trim().email('Enter a valid email.'),
  password: z.string().min(1, 'Enter your password.'),
});
type Values = z.infer<typeof schema>;
export function LoginForm() {
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });
  const pending = form.formState.isSubmitting;
  return (
    <form
      noValidate
      onSubmit={form.handleSubmit(async (values) => {
        form.clearErrors('root');
        try {
          const { error } = await supabase.auth.signInWithPassword(values);
          if (error) throw error;
        } catch {
          form.setError('root', {
            message: 'Could not sign in. Check your credentials and try again.',
          });
        }
      })}
    >
      <fieldset disabled={pending}>
        <Flex direction="column" gap="4">
          <Text as="label" htmlFor="login-email" size="2" weight="medium">
            Email
            <TextField.Root
              id="login-email"
              type="email"
              autoComplete="username"
              {...form.register('email')}
              aria-invalid={Boolean(form.formState.errors.email)}
              aria-describedby="login-email-error"
              mt="2"
            />
          </Text>
          <Text id="login-email-error" role="alert" color="red" size="2">
            {form.formState.errors.email?.message}
          </Text>
          <Text as="label" htmlFor="login-password" size="2" weight="medium">
            Password
            <TextField.Root
              id="login-password"
              type="password"
              autoComplete="current-password"
              {...form.register('password')}
              aria-invalid={Boolean(form.formState.errors.password)}
              aria-describedby="login-password-error"
              mt="2"
            />
          </Text>
          <Text id="login-password-error" role="alert" color="red" size="2">
            {form.formState.errors.password?.message}
          </Text>
          {form.formState.errors.root && (
            <Text role="alert" color="red">
              {form.formState.errors.root.message}
            </Text>
          )}
          <Button size="3" type="submit" disabled={pending}>
            {pending ? 'Signing in…' : 'Sign in'}
          </Button>
        </Flex>
      </fieldset>
    </form>
  );
}
