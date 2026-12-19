# Warehouse Log Improvement Review

This document reviews the current prototype and proposes improvements for a production implementation. Recommendations are grouped by impact and include concrete file or behavior targets.

## Review decisions

- **Implement:** 1.3, 1.5, 1.6, 2.1-2.3, 2.5-2.7, 3.2-3.3, 4.1-4.5, 5.1-5.4, 5.6, 6.1-6.2, 6.4, 7.1-7.4, 8.2-8.4, 9.1, 9.3, 10.1-10.2, 10.4, 11.1-11.7, 12.1-12.2, 13.1, 14.3, 15.1, 15.3, 15.5
- **Do not implement:** 1.1 in the storage shape can remain with session and box IDs omitted only; the IDs may change on reload, and the Mantine color should not be stored
- **Defer with a lightweight migration rule:** 1.2 - absent schema version means schema version 0
- **Do not preserve IDs:** 1.4
- **No current need:** 2.4, 4.6, 5.5, 5.7, 6.3, 7.5-7.6, 8.1, 9.2, 10.3, 10.5, 12.3-12.4, 13.2-13.4, 14.1-14.2, 14.4
- **Confirmed prototype behavior:** 3.1, 3.4 - completed sessions are deleted
- **Corrected decisions:** 7.4 only the QR value and form anchor need deduplicating; "share/export" is not an existing requirement
- **Reporting decisions:** 15.1 use the current device timezone; 15.2 the Airtable form requires two decimal places, with no separate export requirement; 15.4 is unnecessary because the modal blocks session data changes

## 1. Critical correctness and data integrity

### 1.1 Stop persisting derived presentation data

[session-store.ts](src/features/sessions/session-store.ts) currently persists the Mantine `color` field by copying the session object through `partialize`.

Color is derived from the session name. It should be recalculated from `session.name` during both normal creation and hydration.

Preferred persisted shape:

```ts
type PersistedSession = {
  startedAt: number;
  name: string;
  boxes: PersistedBox[];
};

type PersistedBox = {
  weightKg: number;
  loggedAt: number;
};
```

Do not persist Mantine-specific color names or UI state.

### 1.2 Add a storage schema version

Do not add full schema-version machinery now. If the storage format later changes, infer an absent version as version `0` and add migration support only when a versioned format is actually introduced.

When needed, use an envelope such as:

```ts
type PersistedState = {
  schemaVersion: 1;
  sessions: PersistedSession[];
};
```

On load:

1. Detect the schema version.
2. Run a migration if a supported older version is found.
3. Reject or quarantine unsupported future versions.
4. Return a clean initial state if corruption is detected.

Do not silently accept partially valid data.

### 1.3 Make persistence validation complete

The validator should verify every field:

- Session IDs are non-empty strings.
- Session names are non-empty strings.
- `startedAt` is a finite, valid timestamp.
- Box IDs are non-empty strings.
- `weightKg` is finite and greater than zero.
- `loggedAt` is a finite, valid timestamp.
- Session and box IDs are unique.
- There are no unexpected or invalid nested values.

Validate immediately after reading storage and before merging.

### 1.4 Preserve existing behavior during migration
IDs may change during reload and do not need to be preserved.

If a future migration introduces ID-preserving behavior, it should preserve the legacy policy: regenerate IDs from legacy or new records unless stable IDs become a requirement.

Migration should also:

- Trim names.
- Remove invalid boxes or sessions only under an explicit policy.
- Preserve valid data.
- Surface a warning when data is skipped or repaired.

### 1.5 Wrap storage operations safely

Zustand persistence should handle browser storage failures.

Add handling for:

- `localStorage` unavailable.
- Private browsing or quota errors.
- Read/parse errors.
- Write failures.
- Partial/corrupt JSON.

The app should continue running in memory when persistence is unavailable.

### 1.6 Add domain-level error results

Actions such as `createBox`, `removeBox`, and `updateBoxWeight` currently throw for missing records.

Throwing can work for internal invariants, but user-facing failures should not cause the UI or store to fail unexpectedly. Prefer explicit results:

```ts
type ActionResult =
  | { ok: true }
  | { ok: false; error: "SESSION_NOT_FOUND" | "BOX_NOT_FOUND" | "INVALID_WEIGHT" };
```

At minimum, each mutation must validate its inputs and make missing-session/missing-box behavior explicit.

## 2. Domain and state improvements

### 2.1 Separate domain operations from Zustand

[session-store.ts](src/features/sessions/session-store.ts) combines immutable state updates with domain validation and ID generation.

Move more logic into [session-domain.ts](src/features/sessions/session-domain.ts):

- Create session
- Create box
- Update box weight
- Remove box
- End session
- Calculate metrics
- Validate names and weights

The store should mainly orchestrate domain operations.

### 2.2 Centralize session lookup

Session lookup is repeated throughout cards and modals.

Add stable selectors:

```ts
getSessionById(state, sessionId)
getSessionMetricsById(state, sessionId)
getSessionIds(state)
```

Keep selectors in a dedicated module or alongside the store.

### 2.3 Remove duplicate metric calculations

The following locations should use a single metrics helper:

- Session cards
- Add-box notifications
- Manage boxes modal
- End session modal

The domain helper should provide all:

- `totalBoxes`
- `totalWeightKg`
- `durationHours`

Avoid manually reducing `session.boxes` in components.

### 2.4 Use immutable identifiers as canonical state
No change is needed for this prototype.

Session and box IDs may be regenerated during hydration. The storage format intentionally omits IDs to reduce persisted bytes.

### 2.5 Make the clock injectable

[session-domain.ts](src/features/sessions/session-domain.ts) currently obtains `Date.now()` inside domain logic.

Abstract time behind a clock function:

```ts
type Clock = () => number;
```

This improves:

- Consistency within a mutation.
- Relative date behavior.
- Duration calculations.
- Future session lifecycle operations.

### 2.6 Consider separate UI state from domain state

The modal Zustand stores in [EndSessionModal.tsx](src/features/sessions/EndSessionModal.tsx) and [ManageBoxesModal.tsx](src/features/sessions/ManageBoxesModal.tsx) are small and local to one interaction.

Prefer local state or a shared modal state if:

- No other component needs the modal state.
- The modal is not restored or used in deep links.
- No cross-component coordination is required.

Keep active sessions and box records in Zustand; do not use the session store for popover open state unless it is genuinely global.

### 2.7 Add an explicit end-session lifecycle

The app currently removes a session directly after confirmation.

Define one store/domain operation:

```ts
endSession(sessionId): ActionResult
```

This operation should:

- Verify the session exists.
- Verify reporting confirmation happened.
- Record a submission/ended timestamp if applicable.
- Remove or archive it consistently.

Keeping this in a domain operation prevents the end-session modal from becoming responsible for the business rule.

## 3. Data model improvements

### 3.1 Record session end state
No change is needed.

Sessions are deleted when completed, so historical end state is intentionally not retained.

```ts
endedAt?: number;
submittedAt?: number;
status: "active" | "completed";
```

The UI can then support active and completed views without losing submitted session history.

### 3.2 Preserve decimal and numeric precision

Weight values should be normalized deliberately.

Consider:

- Defining a maximum allowed weight.
- Limiting decimal places.
- Storing values in integer grams internally.
- Keeping kilograms as a display/export format.

This avoids floating-point artifacts and makes totals and CSV/report exports predictable.

If integer grams are not desirable, at least:

- Round inputs to a documented precision.
- Round derived totals consistently.
- Define whether totals use decimal or floating-point formatting.

### 3.3 Sort session and box records

Define ordering in the domain model or store:

- Sessions should have a documented newest-first or oldest-first order.
- Boxes should store chronological order or be sorted with `loggedAt`.

The UI currently relies on `toReversed()`. That mutates no data but is ES2023-specific and not especially self-describing.

### 3.4 Add safe session and box deletion rules
No additional rules are needed for the current prototype.

Deleted sessions remove their boxes automatically. The remaining action rules are:

- Ending a session with no boxes.
- Removing a session with boxes.
- Removing a box after end-session submission.
- Editing a box weight after submission.

If sessions are active only until explicitly ended, prevent edits after lifecycle completion.

## 4. Form and validation improvements

### 4.1 Share form validation with the domain

The session name and weight rules are duplicated across UI components and store actions.

Use shared domain validators and adapt their results for Mantine form fields.

This prevents UI and store validation from drifting.

### 4.2 Reject whitespace-only names

The create-session form should validate trimmed names.

Also consider:

- Maximum name length.
- Unicode normalization.
- Leading/trailing whitespace normalization.
- Repeated internal whitespace policy.

### 4.3 Validate weights consistently

The UI should reject:

- Zero.
- Negative numbers.
- `NaN`.
- Infinity.
- Values outside the supported range.

The store should perform the same validation, not rely on the form.

### 4.4 Reset forms after submission

The create-session form is recreated under its popover, but shared form behavior should be explicit.

Ensure:

- Successful submission clears or resets the form.
- Failed submission preserves the entered value.
- Popover close resets stale state.
- Editing popovers restore the current value every time.

### 4.5 Improve keyboard and focus behavior

Audit:

- Initial focus in popovers.
- Escape behavior.
- Focus return after popover close.
- Submit with Enter.
- Modal close button labels.
- Disabled submit behavior while invalid.

Avoid using `Popover withOverlay` unless the overlay provides clear focus and interaction behavior.

### 4.6 Prevent duplicate submissions
No change is needed.

Create-session and add-box operations are synchronous, so duplicate asynchronous submission protection is unnecessary.

## 5. UI component improvements

### 5.1 Split large modal components

[ManageBoxesModal.tsx](src/features/sessions/ManageBoxesModal.tsx) and [EndSessionModal.tsx](src/features/sessions/EndSessionModal.tsx) contain orchestration, data selection, and repeated UI blocks.

Extract:

- Modal header
- Session summary
- Box table
- Edit weight control
- Remove box confirmation
- Submission timeline
- QR/report section

Keep feature-level files, not a deep general component hierarchy.

### 5.2 Extract session form components

`CreateSessionForm` and `AddBoxForm` should have dedicated files or be moved near the corresponding action components.

A reasonable structure is:

```text
features/sessions/
  components/
  forms/
  modals/
  session-store.ts
  session-domain.ts
```

Do not split for the sake of folder depth.

### 5.3 Improve card responsiveness

`SimpleGrid cols={2}` may be too rigid on narrow screens.

Use Mantine breakpoints or container-aware sizing:

- One column on small screens.
- Two columns on medium/large screens.

Audit card action buttons as they may overflow or become too cramped on mobile.

### 5.4 Improve empty and loading states

Add clear states for:

- No sessions.
- No boxes.
- Persistence unavailable.
- Session missing after hydration.
- Modal opened with stale session ID.
- Storage migration failure.

The UI should never rely on thrown component errors for normal stale state.

### 5.5 Improve confirmation UX

The remove-box and end-session actions use potentially destructive actions.

Consider:

- Clear labels describing consequences.
- Confirmation text that names the session or box.
- Red or warning styling consistently.
- Preventing accidental outside-click removal.
- Closing or repositioning popovers after confirmation.

### 5.6 Improve notification behavior

Add-box notifications include total metrics but derive values before adding.

Improve:

- Generate metrics after the store mutation rather than estimating.
- Provide a remove/undo action if appropriate.
- Limit notification frequency.
- Use accessible notification labels.

The notification should not become stale if the mutation throws or fails.

### 5.7 Improve session card rendering
No change is needed.

The session cards are intentionally minimal. Do not add:

- Total boxes.
- Total weight.
- Session duration.
- Last box timestamp.

Keep the card focused on the worker name and session controls.

## 6. Relative date improvements

### 6.1 Replace the global interval

[RelativeDate.tsx](src/shared/RelativeDate.tsx) creates one module-level `setInterval` for every imported instance.

Move the interval into a hook such as `useNow`:

- Start it only in mounted components.
- Clean it up on unmount.
- Share a single timer if multiple relative-date components are visible.

### 6.2 Sync relative dates with visibility

When a tab is inactive or hidden:

- Throttle updates.
- Resume immediately on visibility change.
- Avoid unnecessary CPU and battery use.

### 6.3 Handle invalid timestamps
No change is needed.

The prototype only creates timestamps internally and does not need extra invalid-timestamp handling.

### 6.4 Improve semantic output

Wrap relative dates in a semantic `<time>` element with an ISO `dateTime` attribute.

Keep the Mantine tooltip for full local date/time detail.

## 7. External Airtable integration

### 7.1 Move configuration out of URL code

[createFormUrl.ts](src/shared/createFormUrl.ts) currently contains a fixed Airtable base URL and field IDs.

Move these to typed environment configuration.

```text
VITE_AIRTABLE_FORM_URL
VITE_AIRTABLE_FIELD_DATE
VITE_AIRTABLE_FIELD_NAME
```

Only include secret data if an integration actually requires it. Prefill values should not contain API credentials.

### 7.2 Create a typed Airtable summary

Define a typed report object:

```ts
type DailySortSummary = {
  date: string;
  name: string;
  durationHours: number;
  boxCount: number;
  totalWeightKg: number;
};
```

The end-session modal should generate this once and pass it to the URL builder.

### 7.3 Validate environment configuration

At startup or on URL creation:

- Validate required URLs.
- Detect malformed URLs.
- Detect missing field IDs.
- Fail clearly instead of generating broken links.

### 7.4 Reduce duplicate URL creation

The end-session modal creates both `formUrl` and a QR code URL with duplicated inputs.

Create the URL once and reuse it for:

- QR code.
- Anchor.

### 7.5 Consider generating QR values safely
No change is needed.

The existing QR code and Airtable URL are sufficient for the prototype.

### 7.6 Separate submission from local deletion
No change is needed.

The current checkbox is the appropriate manual confirmation until the app gains a verified Airtable integration.

## 8. Persistence and migration improvements

### 8.1 Use stable storage keys
No change is needed.

Keep the existing `WH_SESSIONS` storage key while it remains adequate for the prototype.

### 8.2 Avoid partialize mistakes

The partialized state should serialize only explicitly listed fields.

Prefer a dedicated `serializePersistedState` function and `deserializePersistedState` function instead of inline maps.

This makes persistence formats easier to inspect and migrate.

### 8.3 Add persistence diagnostics

Provide non-user-facing diagnostics or logging for:

- Invalid root state.
- Invalid session.
- Invalid box.
- Migration warnings.
- Storage read/write failure.

Use a notification for destructive reset or repair only when the user should know data may be lost.

### 8.4 Do not reset all data silently

When persistence validation fails, the current merge can return initial state. This may discard all existing data.

Before reset:

- Preserve a backup copy in storage.
- Inform the user when data cannot be loaded.
- Provide a retry or export/download option if feasible.

### 8.5 Add export/import
No change is needed.

Export and import are not requirements for the prototype.

## 9. Statistics and animation

### 9.1 Review the `Stat` animation behavior

[Stat.tsx](src/shared/Stat.tsx) stores state and schedules an animated update.

Improve:

- Cancel stale timers when values change rapidly.
- Avoid set-state updates after unmount.
- Make animation optional.
- Use `prevValue !== value` rather than `==`.
- Normalize numeric formatting consistently.

### 9.2 Respect reduced-motion preferences
No change is needed.

Mantine should handle reduced-motion behavior. Do not add a separate application preference.

### 9.3 Define numeric display rules

The app should consistently display:

- Thousands separators.
- Kilogram precision.
- Box counts.
- Duration precision.

Centralize formatters rather than relying on component defaults.

## 10. Accessibility and usability

### 10.1 Improve accessible names

Icon-only remove and edit controls need clear labels.

Examples:

- `Remove box 3`
- `Edit weight for box 3`
- `Close manage boxes`
- `End session for {name}`

### 10.2 Add dialog descriptions

Modals should have:

- A clear title.
- A description.
- Proper `aria-labelledby`.
- Proper focus initialization.
- Logical focus restoration.

### 10.3 Audit contrast

The seeded session color controls headers and avatars.

Verify that:

- Avatar initials remain readable.
- Header text remains readable.
- Colored backgrounds are not used alone to convey state.
- Focus rings remain visible on colored surfaces.

### 10.4 Replace duplicate text states

Empty states should have consistent titles and descriptions.

Avoid giving the "No sessions" and "No boxes" states radically different visual tone unless the semantics differ.

### 10.5 Add status text for asynchronous actions
No change is needed.

The app has no asynchronous store actions.

## 11. Code quality and maintainability

### 11.1 Consolidate barrel exports

Once the feature structure stabilizes, add a minimal:

```text
features/sessions/index.ts
```

Export only public feature components/hooks/actions.

Do not create a barrel for every tiny module.

### 11.2 Add named constants

Replace repeated values with constants:

- Persistence key.
- Storage schema version.
- Minimum/maximum weight.
- Relative date refresh interval.
- Notification timeout.
- Airtable field configuration.

### 11.3 Reduce overly broad component exports

Some components are exported even if not used outside their file.

Keep exports narrow:

- Public: `SessionsCards`, `ManageBoxesModal`, `EndSessionModal`.
- Internal: forms and controls.

### 11.4 Remove unused or duplicated imports

Run lint/build after every larger refactor and remove:

- Unused Mantine exports.
- Unused icons.
- Duplicate imports.
- Dead helper branches.

### 11.5 Use strict and complete TypeScript types

Improve type safety around:

- Persisted state.
- Airtable configuration.
- Modal state.
- Mantine values.
- Numeric parsing.

Avoid casts when runtime validation can provide a usable narrowed type.

### 11.6 Avoid throwing in event handlers

Component code should not assume a store lookup always succeeds.

Handle stale IDs with:

- Closing stale modals.
- Returning an empty state.
- Showing an error or missing-session message.

This is especially important after session removal or storage hydration.

### 11.7 Add concise comments only for non-obvious logic

Storage migration, reporting, and weight precision rules are good candidates for comments.

Avoid comments that restate JSX or basic state updates.

## 12. Performance

### 12.1 Review Zustand selector stability

Selectors that return object literals can trigger rerenders.

For selectors returning derived values, consider:

- `useShallow`.
- `createSelector`-style memoization.
- Stable primitive or scalar values where possible.

Do not select the entire store unless every update is relevant.

### 12.2 Memoize expensive derived state

Memoize only where profiling indicates benefit:

- Session metrics.
- Session lists.
- Relative date formatting.
- QR URL generation.

Avoid wrapping every component in `memo` without evidence.

### 12.3 Lazy-load modals
No change is needed.

The bundle is already small enough for this prototype.

### 12.4 Review bundle configuration
No change is needed.

The bundle warning is not a priority for the prototype.

## 13. Reliability and recovery

### 13.1 Provide a safe reset flow

If persistence is corrupt, provide:

- View recovery options.
- Download/backup corrupt raw data.
- Explicit reset action.
- Confirmation before deleting.

Never reset the only copy automatically.

### 13.2 Add an in-app diagnostic state
No change is needed.

The prototype does not require diagnostic UI.

### 13.3 Plan for offline behavior
No change is needed.

### 13.4 Add an export backup action
No change is needed.

## 14. Developer workflow

### 14.1 Add scripts for verification
No change is needed.

### 14.2 Document the persistence format
No change is needed.

### 14.3 Document external field IDs

The Airtable field IDs are integration contracts.

Document:

- Field purpose.
- Field ID.
- Expected value format.
- Maximum or precision rules.
- Whether field IDs vary by environment.

### 14.4 Create a product-facing report specification
No change is needed.

## 15. Reporting correctness

### 15.1 Define timezone behavior
Use the current device timezone for the report date and duration. No additional timezone configuration is needed.

### 15.2 Define duration rounding
The Airtable form requires exactly two decimal places for `totalHours`. Continue using the existing two-decimal URL formatting.

There is no export requirement in the current app.

### 15.3 Define weight rounding

Weight is submitted using `totalWeightKg.toString()` without explicit precision policy.

Define:

- Maximum decimal places.
- Normalized total.
- Handling of floating-point additions.
- Whether `0.1 + 0.2` should be rendered as `0.3`.

### 15.4 Freeze reporting values at end
No change is needed.

The end-session modal blocks changes to the session while it is open, so the displayed values remain stable.

### 15.5 Prevent inaccurate submission confirmation

A checkbox alone proves acknowledgment, not successful Airtable submission.

Rename or clarify it:

- `I opened the form and submitted the values`
- `I confirmed the details in Airtable`

And keep session removal behind an explicit, clearly worded confirmation.

## 16. Suggested implementation order

1. Add complete persisted-state validation.
2. Continue regenerating session and box IDs during hydration; do not persist IDs.
3. Keep schema-version work deferred; treat a missing version as version 0 if migration is later needed.
4. Centralize metrics and domain operations.
5. Improve store mutation error handling.
6. Add an explicit end-session domain action.
7. Simplify stale modal state behavior.
8. Split large modal and form files.
9. Extract Airtable configuration and typed summaries.
10. Replace the global relative-date interval.
11. Improve weight precision and reporting rules.
12. Improve mobile layout and accessibility.
13. Add storage recovery and corruption handling.
