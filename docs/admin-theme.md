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

## Default button styles

Use `.btn.btn-primary` for the main action, `.btn.btn-secondary` for supporting actions, `.page-tab.is-active` for selected tabs and `.btn-preview-toggle` with `.active` for previews. Use native buttons and the disabled attribute. Keep keyboard outlines visible, including inside scrolling panels.

Define the text, background and border together in the shared stylesheet. Selected tabs and primary actions use navy with white text. Secondary actions use navy on white. Active previews use white on teal. Disabled controls use muted slate on soft blue with a dashed border. Avoid opacity and simultaneous foreground and background fades that make labels disappear. Keep the white gap and teal focus ring.

## Automated guardrails

Run `npm ci`, then `npx playwright install chromium` once per Playwright version. The test can also use installed Google Chrome. Run `npm test` before publishing. The Admin contrast workflow runs the same checks on pushes and pull requests.

The browser test discovers admin HTML pages, skips redirects, loads local styles and samples controls from templates without live requests. It checks 390px and 1280px with default and legacy settings. It simulates states including disabled and checks real hover and keyboard focus on Dashboard and Reporting. Keep 4.5:1 as our readability goal even for disabled labels. Add fixture coverage for new dynamic markup and custom selection states. Review custom backgrounds, live data states and keyboard navigation manually.

## Required checks before publication

1. Maintain a minimum **4.5:1 contrast ratio** for normal text. Check the rendered foreground against the actual surface, including field values, placeholders, muted descriptions, labels, links and status messages.
2. Run `npm test` for palette, saved-color safeguards, asset references and browser checks. Bump the query versions on affected admin pages and the template whenever shared styles or scripts change.
3. Inspect each changed component in a browser at desktop and phone widths. Check default, hover, keyboard focus, selected and unselected states. Verify that long labels wrap, controls remain usable and focus is visible.
4. Repeat with legacy dark card backgrounds and incompatible text settings in a local fixture. Confirm that the shared defaults keep controls readable without rewriting stored settings. Use browser contrast tools for actual rendered combinations. The automated palette test covers only the shared defaults and representative overrides.
5. Keep admin-only changes out of public pages. Record the screens, widths and any untested states in the handoff.
