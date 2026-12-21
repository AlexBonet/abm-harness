# Gate: Diseño

> Visual and interaction quality of screens and components.

## Checks

- Floor: contrast, visible focus, touch targets and a usable mobile layout.
- Reflexes: the project's tokens and design rules are used, not hardcoded values.
- Finish: spacing, hierarchy and states (empty, loading, error) are looked at in a real browser at several widths.
- Rules: DSN-01, DSN-02. Run `{{ABMH}}checks/check.sh diseño`; a FAIL blocks, a NOT RUN is reported. The project's own design document is the reference.

## Who

- Whoever builds the screen, in a real browser. No business logic changes, and no new visual system when the project already has one.

## Applies when

- A change adds or alters a screen, a component or its styling.

## Evidence

- Screenshots at the widths checked, and the list of issues found and fixed.
