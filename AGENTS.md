# userstyles

Stylus userstyles that give websites the same transparent glass look as Zen's
translucent browser chrome. Stylus installs each file in `styles/` from
`https://raw.githubusercontent.com/keewai704/userstyles/main/styles/<file>.user.css`
and updates it when `@version` increases on `main`.

When the user sends only a URL, write or update the style for that site.

## Workflow

1. FoxMCP is the browser interface. Call `profiles_list` to get the
   `profile_id`, then find a tab whose URL matches; otherwise open it with
   `tabs_create` and wait with `content_wait` for
   `document.readyState === "complete" ? true : null`. Ask the user to sign in
   when the page needs it.
2. If the user has already installed the site's style in Stylus, ask them to
   disable it while inspecting, or account for it in the results.
3. Run `tools/probe.js` with `content_execute_script`. It reports the
   page's color custom properties, opaque backgrounds, gradients, dark text,
   opaque borders, and colored shadows for the page and same-origin frames.
   Cross-origin frames cannot be probed; cover them with the frame's URL in
   `@-moz-document`.
4. Prefer overriding the site's theme variables over styling individual
   elements. Fall back to selectors only for hard-coded colors. Look at
   stylesheet rules (`document.styleSheets`) when the origin of a color is
   unclear.
5. Write `styles/<site>.user.css`, named after the site rather than the full
   domain (for example `gamewith.user.css`).
6. Preview without Stylus: `python3 tools/preview.py styles/<site>.user.css`
   prints a script that injects the style into the tab and its same-origin
   frames; run it with `content_execute_script`, then run `tools/probe.js`
   again. Repeat until no opaque surfaces, dark text, or hard borders remain
   outside intended elements. Finish with `python3 tools/preview.py --remove`.
7. Bump `@version` on every change so Stylus picks it up, commit, and push
   `main`. Give the user the raw URL of a new style to install.

Screenshots composite transparency onto white, so judge from probe output, not
from `tabs_capture_screenshot`.

## File format

```css
/* ==UserStyle==
@name         <Site> transparent
@namespace    citrus
@version      1.0.0
@description  Transparent glass UI for <site>
==/UserStyle== */

@-moz-document domain("example.com") {
}
```

Use `url-prefix()` when only part of a host should change, and list every
frame origin the site uses.

## Visual language

The window behind the page is dark and translucent; keep text light.

- Page, app shell, and layout wrappers: `transparent`.
- Raised surfaces such as cards, inputs, and table headers: white at 4–11%
  (`rgb(255 255 255 / 0.04)` up to `0.11`), stronger for nested or active
  states. Hover adds about 4%.
- Borders and separators: white at 8–12%.
- Text: white at 95%, secondary text 66%, tertiary 50%.
- Sticky headers and toolbars: `rgb(0 0 0 / 0.2–0.35)` with
  `backdrop-filter: blur(20px) saturate(1.4)`.
- Menus, popovers, and tooltips: dark glass `rgb(24 22 28 / 0.55–0.6)`, a 10%
  white border, `border-radius: 12px`, `box-shadow: 0 12px 32px -8px
  rgb(0 0 0 / 0.45)`, `backdrop-filter: blur(28px) saturate(1.5)`. Menu items
  get 8px radius and a 10% white highlight.
- Dialogs and sheets: the same glass at about 70% opacity.
- Code blocks and inset wells: black at about 22%.
- Keep images, video, and brand logos untouched. Hide decorative resize
  handles and dividers that only show as hard lines.

Use `!important` on overrides, since site styles and inline styles win
otherwise. Do not add comments to CSS beyond the UserStyle header.

## Zen mods

`mods/<id>/` holds Sine mods for Zen's own UI. `tools/install-mod.sh <id>`
copies one into the Zen profile and registers it in Sine's `mods.json`; Zen
loads it on the next restart. These are local mods, so the home-manager Sine
module in `nixos-configuration` leaves them in place.
