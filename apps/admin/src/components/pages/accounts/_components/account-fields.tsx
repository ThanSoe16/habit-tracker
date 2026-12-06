import { Flex, Text, TextField } from '@radix-ui/themes';
import type { UseFormReturn } from 'react-hook-form';
import type { CreateAccountValues } from '@/features/admin/types';

export function AccountFields({
  form,
  creating,
}: {
  form: UseFormReturn<CreateAccountValues>;
  creating: boolean;
}) {
  return (
    <Flex direction="column" gap="4">
      <Text as="label" size="2" weight="medium" htmlFor="account-name">
        Name
        <TextField.Root
          mt="2"
          id="account-name"
          autoComplete="name"
          maxLength={100}
          {...form.register('name')}
          aria-invalid={Boolean(form.formState.errors.name)}
          aria-describedby="account-name-error"
        />
        <Text as="span" id="account-name-error" color="red" role="alert">
          {form.formState.errors.name?.message}
        </Text>
      </Text>
      <Text as="label" size="2" weight="medium" htmlFor="account-email">
        Email
        <TextField.Root
          mt="2"
          id="account-email"
          type="email"
          autoComplete="email"
          maxLength={254}
          {...form.register('email')}
          aria-invalid={Boolean(form.formState.errors.email)}
          aria-describedby="account-email-error"
        />
        <Text as="span" id="account-email-error" color="red" role="alert">
          {form.formState.errors.email?.message}
        </Text>
      </Text>
      {creating && (
        <Text as="label" size="2" weight="medium" htmlFor="account-password">
          Initial password
          <TextField.Root
            mt="2"
            id="account-password"
            type="password"
            autoComplete="new-password"
            maxLength={128}
            {...form.register('password')}
            aria-invalid={Boolean(form.formState.errors.password)}
            aria-describedby="account-password-error"
          />
          <Text as="span" id="account-password-error" color="red" role="alert">
            {form.formState.errors.password?.message}
          </Text>
        </Text>
      )}
    </Flex>
  );
}
