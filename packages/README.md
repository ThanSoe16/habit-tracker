# Shared packages

Add reusable workspace packages here when two apps need the same code. Give each
package its own `package.json`, explicit exports, and declared dependencies. Apps
should consume shared packages through `workspace:*` dependencies rather than
importing another app's source files.

Habit Tracker currently owns its existing UI and domain code. The portfolio is
independent; no shared runtime package is needed yet.
