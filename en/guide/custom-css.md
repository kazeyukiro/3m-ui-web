---
title: Custom CSS
description: 3m-ui · Custom CSS
---

# Custom CSS

The Custom CSS setting under **Settings → Panel / UI** adjusts the presentation of the panel interface. Styles are kept as plain CSS text in the browser's `localStorage`; they never reach the server database and are not part of Mihomo configuration or subscription output.

## Editing styles

The text area accepts up to 256 KiB of CSS, bounded by UTF-8 byte length and character count. Above the limit, a validation message appears, preview and saving are disabled, and the applied stylesheet stays unchanged.

**Live preview** injects the draft as a temporary stylesheet; `Esc` exits. It does not modify saved content and ends on leaving the settings page. **Save and enable** writes the draft to `localStorage` and enables it.

Other controls:

- **Insert example**: appends the sample stylesheet to the end of the text area.
- **Import CSS**: loads a `.css` file no larger than 256 KiB; the content only fills the text area and must be saved explicitly.
- **Export CSS**: downloads the current text area content as `3m-ui-custom.css`.
- **Enable / Disable**: toggles the saved stylesheet without deleting its text.
- **Cancel**: discards unsaved edits and exits preview.
- **Reset**: clears the saved stylesheet and deletes its `localStorage` entry.

Sample stylesheet:

```css
.app-page-content .ant-card {
  border-radius: 20px;
  border-top: 3px solid #8b77d6;
}

[data-theme="dark"] .app-page-content .ant-card {
  border-top-color: #c9bfff;
}
```

## Storage and scope

The storage key is `3m-ui-custom-css:["<web_path>","<username>"]`, isolated by panel base path and signed-in account. Styles are not synchronised between accounts or browsers and are removed when site data is cleared.

Styles are injected only on authenticated panel pages; the sign-in and password-change screens do not load custom CSS. Signing out or switching accounts discards the active preview and unsaved edits.

## Recovery

When a stylesheet makes the interface unusable, append `?no-css=1` to the settings URL and reopen to suspend all custom CSS; remove it and refresh to restore saved styles.

Custom CSS applies directly as a browser page stylesheet without server-side validation; import stylesheets from trusted sources only.
