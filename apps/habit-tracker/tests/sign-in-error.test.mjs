import test from 'node:test';
import assert from 'node:assert/strict';
import { AuthApiError, AuthRetryableFetchError } from '@supabase/supabase-js';
import { getSignInErrorMessage } from '../src/features/users/services/sign-in-error.ts';

test('DNS and fetch failures explain connectivity without blaming the password', () => {
  const message = getSignInErrorMessage(new AuthRetryableFetchError('Load failed', 0));
  assert.match(message, /internet connection, VPN and DNS/);
  assert.doesNotMatch(message, /password/);
});

test('rejected credentials, unconfirmed email, throttling and service outages have distinct recovery', () => {
  assert.match(
    getSignInErrorMessage(new AuthApiError('private backend details', 400, 'invalid_credentials')),
    /email address or password is incorrect/,
  );
  assert.match(
    getSignInErrorMessage(new AuthApiError('private backend details', 400, 'email_not_confirmed')),
    /Confirm your email/,
  );
  assert.match(
    getSignInErrorMessage(new AuthApiError('private backend details', 429)),
    /Wait a few minutes/,
  );
  assert.match(
    getSignInErrorMessage(new AuthRetryableFetchError('private backend details', 503)),
    /temporarily unavailable/,
  );
});

test('unexpected failures do not expose backend messages, URLs or credential details', () => {
  assert.equal(
    getSignInErrorMessage(new Error('sensitive response')),
    'Could not sign in. Please try again.',
  );
  assert.equal(
    getSignInErrorMessage(new AuthApiError('sensitive response', 400, 'unexpected_failure')),
    'Could not sign in. Please try again.',
  );
});
