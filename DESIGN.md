# Sales Pipeline — Deal Desk

## Look

Since 2026-11-19 the desk uses the shared **App shell** (`app/app-shell.css`, `components/app-shell.tsx`,
see `APP-SHELL.md`): Geist, the `--as-*` light/dark tokens, a sidebar of stage lists with counts (a row of
pills on phones), one list of deals, and the selected deal's brief under the list. Desk-only pieces
(`.dd-*`) live in `app/globals.css` and use the shell tokens only.

- Composition: stage lists → deal list (company, contact, value, age, stage pill) → selected deal brief
  (stage progress, next action, blocker, two note forms, Move to next stage) → honest note → Reset sample.
- Selecting a deal scrolls its brief into view and moves focus to its title.
- Reset sample data is a plain red text button at the bottom, undoable for 6 seconds (App shell rule: no confirm dialogs).
- Floor: text ≥ 12px, controls ≥ 44px, 4.5:1 text contrast in light and dark, forced-colors marks for the chosen deal/stage.

## Integrity

Deal records and values are synthetic. The UI says local browser state and makes no CRM, email, or forecast claim.
