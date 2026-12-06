'use client';

import { useState } from 'react';
import { Box, Button, Flex, Text } from '@radix-ui/themes';
import type { DataValue, UserRecord } from '@/features/admin/types/user-data';

const labels: Record<string, string> = {
  dob: 'Date of birth',
  height_cm: 'Height (cm)',
  weight_kg: 'Weight (kg)',
  target_weight_kg: 'Target weight (kg)',
  body_fat_pct: 'Body fat (%)',
  muscle_mass_kg: 'Muscle mass (kg)',
  file_size: 'File size (bytes)',
  duration: 'Duration (seconds)',
};
export function fieldLabel(key: string) {
  return (
    labels[key] ??
    key
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .replace(/_/g, ' ')
      .replace(/^./, (letter) => letter.toUpperCase())
  );
}
export function shortValue(value: DataValue): string {
  if (value === null || value === '') return 'Not set';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number')
    return value.toLocaleString(undefined, { maximumFractionDigits: 12 });
  if (Array.isArray(value)) return `${value.length} entries`;
  if (typeof value === 'object') return `${Object.keys(value).length} fields`;
  return value;
}
export function recordTitle(record: UserRecord) {
  for (const key of [
    'title',
    'name',
    'app_name',
    'label',
    'day_name',
    'person_name',
    'person',
    'platform',
    'date_key',
    'usage_date',
    'currency',
  ]) {
    const value = record.values[key];
    if (typeof value === 'string' && value) return value;
  }
  return Object.values(record.key).map(String).join(' · ');
}

export function DataValueView({ value }: { value: DataValue }) {
  const [visible, setVisible] = useState(10);
  if (value === null || typeof value !== 'object')
    return (
      <Text as="p" className="data-value">
        {shortValue(value)}
      </Text>
    );
  const entries: [string, DataValue][] = Array.isArray(value)
    ? value.map((item, index) => [String(index + 1), item])
    : Object.entries(value);
  if (!entries.length) return <Text color="gray">No entries</Text>;
  return (
    <Box className="nested-data">
      <Flex direction="column" gap="3">
        {entries.slice(0, visible).map(([key, item]) => (
          <Box key={key}>
            {item !== null && typeof item === 'object' ? (
              <details>
                <summary>
                  {fieldLabel(key)} · {shortValue(item)}
                </summary>
                <Box mt="3">
                  <DataValueView value={item} />
                </Box>
              </details>
            ) : (
              <>
                <Text as="p" size="2" color="gray" mb="1">
                  {fieldLabel(key)}
                </Text>
                <DataValueView value={item} />
              </>
            )}
          </Box>
        ))}
      </Flex>
      {visible < entries.length && (
        <Button mt="3" variant="soft" size="2" onClick={() => setVisible((count) => count + 10)}>
          Show more ({entries.length - visible} remaining)
        </Button>
      )}
    </Box>
  );
}
