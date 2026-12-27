---
title: Custom CSS
description: 3m-ui · Custom CSS
---

# Custom CSS

The **Custom CSS** setting under **Settings → Panel / UI** changes the presentation of the panel interface. Styles are kept as plain CSS text in the browser's `localStorage`; they never reach the server database and are not part of Mihomo configuration or subscription output.

## Editing styles

The text area accepts up to 256 KiB of CSS, bounded by both UTF-8 byte length and character count. Exceeding the limit raises a validation message and disables preview and saving, while the applied stylesheet remains unchanged.

**Live preview** injects the current draft as a temporary stylesheet; `Esc` leaves preview mode. Preview does not modify saved content and is cleared on leaving the settings page. **Save and enable** writes the draft to `localStorage` and applies it.

The remaining controls perform the following operations:

- **Insert example**: appends the sample stylesheet below to the current text.
- **Import CSS**: loads a `.css` file no larger than 256 KiB; the content only fills the text area and requires explicit saving.
- **Export CSS**: downloads the current text area content as `3m-ui-custom.css`.
- **Enable / Disable**: toggles the saved stylesheet without deleting its text.
- **Cancel**: discards unsaved edits and leaves preview mode.
- **Reset**: clears the saved stylesheet and removes its `localStorage` entry.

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

Append `?no-css=1` to the settings URL and reopen the page to suspend all custom CSS when a stylesheet makes the interface unusable. Remove the parameter and refresh to restore the saved styles.

Custom CSS is applied directly as a page stylesheet in the browser without server-side validation; import stylesheets from trusted sources only.
