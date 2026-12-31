# Shared admin theme

Apply these rules to all new and modified admin interfaces. Use the Assessments page in `admin/subscribers.html` as the visual reference and copy `docs/admin-page-template.html` for new pages.

Keep all shared colors and components in `admin/css/admin.css`. Page-specific CSS handles layout. Use existing classes and theme variables for generated content too. Avoid hardcoded text and background colors in pages or scripts. Keep public website styles and settings independent of admin appearance.

| Element | Standard |
| --- | --- |
| Page | Warm light background, existing navy sidebar, shared header and title |
| Card | White surface, dark slate text, subtle border, rounded corners |
| Tool links | Use `.admin-tool-grid` around links with a `strong` title and description. Keep the pale blue secondary surface distinct from white cards. |
| Tabs | `.page-tabs` containing `.page-tab`; white inactive, navy selected with white text, rounded corners |
| Selection | Keep `.is-active`, `aria-selected`, panel visibility, and tab focus in sync |
| Fields | `.form-group` with visible labels; light field backgrounds and dark text, including dropdown options |
| Buttons | Shared primary, secondary, and danger classes |
| Keyboard | Visible focus, arrow/Home/End navigation for tabs |

Reuse shared components. Do not derive text and background from unrelated saved theme variables, or recreate tab colors in individual pages. Avoid bare browser-default controls or custom dark cards in the light workspace. Status colors are for statuses, not new page themes.

Keep unsaved tab content mounted when switching. Use the existing admin authentication and storage helpers. A hidden tab or sign-in redirect does not replace authentication on the server. Do not embed private content into static templates.

## Required checks before publication

1. Maintain a minimum **4.5:1 contrast ratio** for normal text. Check the rendered foreground against the actual surface, including field values, placeholders, muted descriptions, labels, links and status messages.
2. Run `node tests/admin-theme.mjs` for the shared palette, saved-color safeguards and asset references. Bump the query versions on affected admin pages and the template whenever shared styles or scripts change.
3. Inspect each changed component in a browser at desktop and phone widths. Check default, hover, keyboard focus, selected and unselected states. Verify that long labels wrap, controls remain usable and focus is visible.
4. Repeat with legacy dark card backgrounds and incompatible text settings in a local fixture. Confirm that the shared defaults keep controls readable without rewriting stored settings. Use browser contrast tools for actual rendered combinations. The automated palette test covers only the shared defaults and representative overrides.
5. Keep admin-only changes out of public pages. Record the screens, widths and any untested states in the handoff.
