import type { ReactNode } from 'react';
import { Box, Flex, Heading, Text } from '@radix-ui/themes';

export function PageHeading({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <Flex justify="between" align={{ initial: 'start', sm: 'center' }} gap="4" wrap="wrap" mb="6">
      <Box>
        <Text as="p" className="eyebrow" mb="2">
          ADMINISTRATION
        </Text>
        <Heading as="h1" size="8" className="page-heading" mb="2">
          {title}
        </Heading>
        <Text as="p" color="gray">
          {description}
        </Text>
      </Box>
      {action}
    </Flex>
  );
}
