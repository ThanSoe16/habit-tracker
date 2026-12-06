import { Badge } from '@radix-ui/themes';

const colors = {
  active: 'green',
  blocked: 'red',
  sent: 'green',
  failed: 'red',
  pending: 'amber',
  succeeded: 'green',
  admin: 'indigo',
  unconfirmed: 'amber',
} as const;
const labels = {
  active: 'Active',
  blocked: 'Blocked',
  sent: 'SMTP accepted',
  failed: 'Failed',
  pending: 'Review required',
  succeeded: 'Succeeded',
  admin: 'Admin',
  unconfirmed: 'Unconfirmed',
} as const;
export function StatusBadge({ status }: { status: keyof typeof colors }) {
  return (
    <Badge color={colors[status]} variant="soft">
      {labels[status]}
    </Badge>
  );
}
export function DateTime({ value }: { value: string | null }) {
  return value ? (
    <time dateTime={value} title={value}>
      {new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
    </time>
  ) : (
    <span>Never</span>
  );
}
