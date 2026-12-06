import { isAuthApiError, isAuthRetryableFetchError } from '@supabase/supabase-js';

/** Keep connection failures distinct from rejected credentials without exposing backend details. */
export function getSignInErrorMessage(error: unknown): string {
  if (isAuthRetryableFetchError(error)) {
    return error.status >= 500
      ? 'The sign-in service is temporarily unavailable. Please try again shortly.'
      : 'Could not reach the sign-in service. Check your internet connection, VPN and DNS settings, then try again.';
  }
  if (isAuthApiError(error)) {
    if (error.status === 429)
      return 'Too many sign-in attempts. Wait a few minutes, then try again.';
    if (error.code === 'email_not_confirmed')
      return 'Confirm your email address before signing in.';
    if (error.code === 'invalid_credentials')
      return 'The email address or password is incorrect. Please try again.';
    if (error.status >= 500)
      return 'The sign-in service is temporarily unavailable. Please try again shortly.';
  }
  return 'Could not sign in. Please try again.';
}
