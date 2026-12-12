# FormatFlow

**Precision formatting for Microsoft Word.** · v0.4 Beta

[Website & installation / 安装说明](https://linda-luo9.github.io/FormatFlow/)

FormatFlow is a lightweight Word add-in for batch formatting and text processing. Select a document scope, combine content types with position filters, choose formatting attributes, preview individual matches, and apply changes only to selected results.

## Features
- Chinese, English, numbers and punctuation; inside/outside parentheses; body or selection.
- Font, size, color, bold, italic, underline and highlight. Unselected attributes remain unchanged.
- Preview, exclude individual matches, select all, invert and locate (body mode).
- Full-width/half-width round parentheses and case-sensitive find/replace.
- Chinese/English interface and local formatting preferences.

## Beta installation
See the [installation page](https://linda-luo9.github.io/FormatFlow/). The XML manifest points to the hosted add-in; no Node.js or local server is required for users. This is a sideloaded beta, not a Microsoft Marketplace listing. Mac has been used for local development; hosted and Windows behavior still need validation. Office policy may restrict installation.

## Privacy and limitations
The add-in processes document text inside the Office client and does not send document contents to a custom server or AI service. GitHub Pages and Microsoft's Office.js CDN serve the app resources and may handle ordinary web request metadata. Preferences are stored locally, excluding document content and search/replace terms. ReadWriteDocument permission is necessary to perform edits. Body paragraphs only; maximum 5,000 matches per scan; malformed parentheses may cause a paragraph to be skipped for position filters. Test on a copy of important documents. Undo behavior can vary with large operations.

## Development
Static HTML/CSS/JavaScript, Office.js, and an XML manifest. Run `node test.cjs` for pure matching tests (Node is only required for development). Report bugs via GitHub Issues without posting sensitive document contents. No open-source license has been selected yet.
