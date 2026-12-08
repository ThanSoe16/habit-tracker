# Shared packages

Add reusable workspace packages here when two apps need the same code. Give each
package its own `package.json`, explicit exports, and declared dependencies. Apps
should consume shared packages through `workspace:*` dependencies rather than
importing another app's source files.

Habit Tracker owns its existing UI and domain code. The portfolio remains
independent. `@habit-tracker/database-types` contains generated public database
types used by the admin browser and the Supabase Edge Functions. It contains no
credentials or runtime database client. See `apps/admin/README.md` for generation.

`@habit-tracker/habit-settings` shares schedule/measurement validation, row contracts
and display labels between admin habit publication and recipient notifications.
It contains no app UI, database client or account state.
