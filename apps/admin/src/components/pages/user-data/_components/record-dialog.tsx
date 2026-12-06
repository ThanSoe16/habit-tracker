'use client';

import { Box, Button, Dialog, Flex, Text } from '@radix-ui/themes';
import type { RecordKey, UserDataset } from '@/features/admin/types/user-data';
import { useUserRecord } from '@/features/admin/services/queries';
import { QueryFeedback } from '@/components/shared/list-controls';
import { DataValueView, fieldLabel } from './data-values';

export function RecordDialog({
  userId,
  dataset,
  recordKey,
  title,
  onClose,
}: {
  userId: string;
  dataset: UserDataset;
  recordKey: RecordKey;
  title: string;
  onClose: () => void;
}) {
  const query = useUserRecord({ userId, dataset, key: recordKey });
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Content maxWidth="720px">
        <Dialog.Title>{title}</Dialog.Title>
        <Dialog.Description mb="4" size="2">
          Read-only details from this user’s account.
        </Dialog.Description>
        <QueryFeedback
          pending={query.isPending}
          error={query.isError}
          retry={() => void query.refetch()}
        />
        {query.data && (
          <Flex direction="column" gap="4">
            {Object.entries(query.data).map(([field, value]) => (
              <Box key={field} className="record-field">
                <Text as="p" size="2" weight="medium" color="gray" mb="2">
                  {fieldLabel(field)}
                </Text>
                <DataValueView value={value} />
              </Box>
            ))}
          </Flex>
        )}
        {query.isSuccess && query.data === null && <Text>This record is no longer available.</Text>}
        <Flex justify="end" mt="5">
          <Dialog.Close>
            <Button variant="soft" color="gray">
              Close
            </Button>
          </Dialog.Close>
        </Flex>
      </Dialog.Content>
    </Dialog.Root>
  );
}
