# ColdE design system

ColdE uses the visual language of a correspondence desk. Each surface has a job. Paper holds the page, a lighter sheet holds the work, ink carries the copy, and postal red marks the next action. Layouts can use open space and horizontal rules to group related content. Give standalone cards a border on every side.

## Color

The root sets the light palette. The saved dark preference sets `.dark` on the document element. Use the same role in both themes.

| CSS variable | Light | Dark | Use |
| --- | --- | --- | --- |
| `--paper` | #F8F6EF | #181818 | Page background |
| `--surface` | #FFFDF7 | #1F1F1F | Forms, cards, reading surfaces |
| `--surface-muted` | #EDEAE0 | #272727 | Table headings and neutral labels |
| `--ink` | #24241F | #F8F6EF | Body text and headlines |
| `--ink-muted` | #5E5D53 | #C5C1B6 | Descriptions and metadata |
| `--line` | #CFCBBD | #47453F | Dividers and card edges |
| `--control-border` | #828074 | #8C897F | Field and secondary button outlines |
| `--accent` | #AD3427 | #FF9A83 | Primary action, links and focus rings |
| `--accent-hover` | #87271D | #FFB5A3 | Primary action on hover |
| `--on-accent` | #FFFDF7 | #181818 | Text on a solid accent fill |
| `--accent-mark` | #E0543D | #F17459 | Stamps, postmarks and illustration details |
| `--accent-soft` | #FAE7DE | #313131 | Selected navigation and choices |

Use the `--success`, `--warning` and `--destructive` pairs with their corresponding `--success-soft`, `--warning-soft` and `--danger-soft` surfaces. Write out the state as text. Neutral informational notices use muted ink on a muted surface.

## Typography

Manrope gives headlines a tight, deliberate silhouette. Geist keeps longer messages and forms readable. Geist Mono distinguishes dates, counts, metadata and schedule values. Use `--display`, `--body` and `--mono`. Headings balance their lines. Paragraphs use pretty wrapping.

Each named style has a reusable CSS class, such as `.heading-1`, `.body-3` and `.caption-4`. Sizes below are CSS pixels at the default 16px root size.

| Named style | Font size / line height | Weight |
| --- | --- | --- |
| Heading 1, 2, 3 | 60/60, 48/48, 36/40 | 600 |
| Heading 4, 5, 6 | 30/36, 24/32, 20/28 | 600 |
| Title 1, 2, 3, 4, 5 | 20/28, 18/28, 16/24, 14/20, 12/16 | 500 |
| Body 1, 2, 3 | 16/24 | 600, 500, 400 |
| Body 4, 5, 6 | 14/20 | 600, 500, 400 |
| Button-lg, Button-md, Button-sm, Button-Xsm | 18/28, 16/24, 14/20, 12/16 | 600 |
| Caption 1, 2 | 14/20 | 500, 400 |
| Caption 3, 4, 5 | 12/16 | 600, 500, 400 |

The type tokens run from `--text-xs` through `--text-9xl`. Pair each size with its corresponding `--leading-*` token. A narrow viewport can use a smaller heading step while preserving the semantic heading level.

## Spacing and geometry

| Token suffix for `--space-*` | 0 | 25 | 50 | 75 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Pixels | 0 | 2 | 4 | 8 | 12 | 16 | 24 | 32 | 40 | 48 | 64 | 80 | 96 |

Controls use the 4px `--radius-sm`. The 6px `--radius-md` and 8px `--radius-lg` provide the next steps for larger surfaces. For shapes inset less than 32px, subtract the inset from the outer radius. When the result is 2px or less, a square inner edge works. A full radius suits switch tracks.

## Shared components

- **Actions.** Use `.btn-primary` for the next action, `.btn-secondary` for alternatives, and `.btn-danger` for destructive choices. Primary buttons use 8px vertical and 12px horizontal padding. Give icon buttons an accessible name. Controls have a minimum 44px target height.
- **Forms.** Use `.form-group`, a connected `.label`, and `.input` or `.textarea`. Helper text uses Caption 2. For validation, connect the error to its field with `aria-describedby` and mark the field `aria-invalid`.
- **Notices.** Use `.alert` with `.alert-success`, `.alert-warning`, `.alert-error` or `.alert-info`. Put the result and a practical next step near its source. Use a status region for a completed action and an alert region for a blocking error.
- **Cards.** Use `.card` for a working surface, `.card-sm` for a compact group and `.stat-card` for a measurement. Standard padding is 24px and compact padding is 16px. Section titles carry the hierarchy.
- **Tables.** The `.table-container` wrapper confines horizontal scrolling to the data. Use header cells and meaningful column names. Counts align with tabular numerals. A status badge pairs its color with a word.
- **Loading and empty views.** Shape `.skeleton` blocks to match the rows or fields that will appear. Provide a text status and mark decorative blocks hidden from assistive technology. Use `.empty-state`, `.empty-title` and `.empty-desc` with a concrete next action.
- **Focus.** Keyboard focus uses a 2px ring with a 3px offset. The `.skip-link` becomes visible on focus. The `.sr-only` class provides an accessible label where a visible one would repeat the surrounding context.

## Motion

`--ease-out` is `cubic-bezier(0.22, 1, 0.36, 1)`. Hover feedback uses 300ms, position changes use 500ms, and an entering section can use 700ms. Animate transform and opacity. Reduced motion makes state changes immediate and keeps content visible.

## Contrast reference

| Pair | Light | Dark |
| --- | --- | --- |
| Body ink on paper | 14.42:1 | 16.42:1 |
| Muted ink on paper | 6.13:1 | 9.87:1 |
| Accent text on paper | 5.89:1 | 8.63:1 |
| Primary button label on its fill | 6.26:1 | 8.63:1 |
| Control outline against its surface | 3.90:1 | 4.71:1 |

These ratios use the relative luminance of the named color pairs. Verify component combinations and keyboard focus in both themes when adding a new surface.

## Redesign verification

The browser checks ran against the Next.js development server with isolated account and campaign data. At 375, 390, 768 and 1280 CSS pixels, the public pages and signed-in screens stayed within the viewport. Automated WCAG A and AA checks ran at 375 and 1280 pixels in light and dark themes. Dark-mode checks included populated tables.

Keyboard checks covered the mobile workspace menu, both email detail dialogs, Escape dismissal and focus return. Flow checks covered the six-step wizard, template preview, single and bulk composition, portfolio form, settings, admin user detail and all six Gmail callback errors. The homepage sample was produced by the manual-template preview. A live Google authorization, Gmail connection and test delivery require an account owner’s mailbox.
