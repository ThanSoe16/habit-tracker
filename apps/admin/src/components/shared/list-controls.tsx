'use client';

import { useEffect } from 'react';
import { parseAsInteger, parseAsString, useQueryStates } from 'nuqs';
import { Box, Button, Callout, Flex, Select, Skeleton, Text, TextField } from '@radix-ui/themes';
import { Search, RefreshCw } from 'lucide-react';

export function useListParams(statuses: readonly string[]) {
  const [values, setValues] = useQueryStates({
    q: parseAsString.withDefault(''),
    status: parseAsString.withDefault('all'),
    page: parseAsInteger.withDefault(1),
  });
  const params = {
    search: values.q.slice(0, 254),
    status: statuses.includes(values.status) ? values.status : 'all',
    page: Math.min(100000, Math.max(1, values.page)),
  };
  return { params, setValues };
}

type ControlsProps = {
  search: string;
  status: string;
  placeholder: string;
  statuses: readonly { value: string; label: string }[];
  onSearch: (value: string) => void;
  onStatus: (value: string) => void;
  onRefresh: () => void;
  fetching: boolean;
};
export function ListControls(props: ControlsProps) {
  return (
    <Flex
      direction={{ initial: 'column', sm: 'row' }}
      gap="3"
      p="4"
      align={{ initial: 'stretch', sm: 'center' }}
    >
      <Box flexGrow="1">
        <TextField.Root
          aria-label={props.placeholder}
          placeholder={props.placeholder}
          value={props.search}
          maxLength={254}
          onChange={(event) => props.onSearch(event.target.value)}
        >
          <TextField.Slot>
            <Search size={16} />
          </TextField.Slot>
        </TextField.Root>
      </Box>
      <Select.Root value={props.status} onValueChange={props.onStatus}>
        <Select.Trigger aria-label="Filter by status" />
        <Select.Content>
          {props.statuses.map((item) => (
            <Select.Item key={item.value} value={item.value}>
              {item.label}
            </Select.Item>
          ))}
        </Select.Content>
      </Select.Root>
      <Button variant="outline" color="gray" onClick={props.onRefresh} disabled={props.fetching}>
        <RefreshCw size={15} />
        {props.fetching ? 'Refreshing…' : 'Refresh'}
      </Button>
    </Flex>
  );
}

export function Pagination({
  page,
  total,
  onChange,
}: {
  page: number;
  total: number;
  onChange: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / 20));
  useEffect(() => {
    if (page > pages) onChange(pages);
  }, [page, pages, onChange]);
  return (
    <Flex px="4" py="3" justify="between" align="center" gap="3" wrap="wrap">
      <Text size="2" color="gray">
        {total.toLocaleString()} results · Page {Math.min(page, pages)} of {pages}
      </Text>
      <Flex gap="2">
        <Button
          size="2"
          variant="outline"
          color="gray"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
        >
          Previous
        </Button>
        <Button
          size="2"
          variant="outline"
          color="gray"
          disabled={page >= pages}
          onClick={() => onChange(page + 1)}
        >
          Next
        </Button>
      </Flex>
    </Flex>
  );
}

export function QueryFeedback({
  pending,
  error,
  retry,
}: {
  pending: boolean;
  error: boolean;
  retry: () => void;
}) {
  if (pending)
    return (
      <Flex p="4" gap="3" direction="column" aria-label="Loading records" aria-busy="true">
        {[1, 2, 3].map((id) => (
          <Skeleton key={id} height="48px" />
        ))}
      </Flex>
    );
  if (error)
    return (
      <Box p="4">
        <Callout.Root color="red" role="alert">
          <Callout.Text>
            Could not load the latest information. Previously loaded records are kept when
            available.
          </Callout.Text>
        </Callout.Root>
        <Button mt="3" variant="outline" onClick={retry}>
          Try again
        </Button>
      </Box>
    );
  return null;
}
