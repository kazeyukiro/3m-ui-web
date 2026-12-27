---
title: Custom CSS
description: 3m-ui · Custom CSS
---

# Custom CSS

The **Custom CSS** card under **Settings → Panel / UI** adjusts the appearance of the panel interface. Styles are kept as plain CSS text in the browser's `localStorage`. They are not written to the server database and do not affect Mihomo configuration or subscription output.

## Usage

Write CSS in the text area and turn on **Live preview** to inspect it temporarily; press `Esc` to leave the preview. Previewing does not change the saved stylesheet. Click **Save and enable** to store and apply the styles.

The card also provides:

- **Insert example**: appends a sample stylesheet to the current text; it illustrates card radius, a top border and a dark-theme colour override.
- **Import CSS**: loads a `.css` file from the local machine. Imported content only fills the editor and is never applied automatically; review and save it explicitly. The file limit is 256 KiB.
- **Export CSS**: downloads the current editor content as `3m-ui-custom.css`.
- **Enable / Disable**: turns the saved stylesheet on or off without deleting its text.
- **Cancel**: discards unsaved edits and leaves preview mode.
- **Reset**: clears the saved stylesheet and removes its browser storage entry.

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

The storage key combines the panel base path and the signed-in username: `3m-ui-custom-css:["<web_path>","<username>"]`. Accounts and panel paths are isolated from one another. Styles do not follow the user to another browser and are lost when browser site data is cleared.

Styles are injected only on authenticated panel pages. The sign-in and password-change screens skip custom CSS so that a broken stylesheet cannot lock out the administrator. Signing out or switching accounts discards any active preview and unsaved edits.

The stylesheet is limited to 256 KiB (UTF-8 byte length, with the character count also capped at that value). When the limit is exceeded, an error is shown and preview and saving are disabled; already applied styles remain unchanged.

## Recovery

If a custom stylesheet makes the interface unusable, append `?no-css=1` to the settings URL and reopen the page to pause all custom CSS. Remove the parameter and refresh to restore the saved styles. **Live preview** is useful while iterating; leaving the settings page exits preview mode automatically.

Use CSS from sources you trust. Custom CSS is applied directly as a page stylesheet in the browser without server-side validation.
