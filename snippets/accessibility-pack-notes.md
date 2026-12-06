# Accessibility pack — notes

Companion notes for `accessibility-pack.css`. Each rule exists because
of a real failure mode on Shopify storefronts.

## 1. `:focus-visible` — visible keyboard focus

**The problem:** a customer tabbing through a store cannot see where
they are. Most themes remove outlines entirely (`outline: none` on
everything), which is the single most common accessibility failure.

**The fix:** `:focus-visible` shows an outline only for keyboard
navigation. Mouse users never see it, so the design stays clean and
keyboard users can always see their place. The `:focus:not(:focus-visible)`
fallback removes the outline for mouse clicks in browsers that support
the selector.

## 2. `.visually-hidden` — screen-reader text

**The problem:** a link or button with no visible text (an icon-only
search button, a "Menu" icon) has no accessible name. A screen reader
announces just "button" or "link", and the customer has no idea what it
does.

**The fix:** put the name in a `<span class="visually-hidden">` inside
the control, or use `aria-label` on the control itself. Never hide
that text with `display: none` — that removes it from the accessibility
tree, so the screen reader never announces it at all. The
`.visually-hidden` class keeps the text in the tree while hiding it
visually.

## 3. Icon-only header buttons need an accessible name

**The problem:** the search, account and cart icons in the header are
usually bare SVGs inside a `<button>` or `<a>` with no text. A screen
reader announces "button", "button", "button" — three identical,
meaningless controls.

**The fix:** add `aria-label` to each one:

```html
<button class="header__icon header__icon--search" aria-label="Search">
```

or a visually-hidden span inside the button. Do the same for the cart
(`aria-label="Cart, 2 items"` — update the count when it changes) and
the mobile menu toggle (`aria-label="Menu"`, `aria-expanded` toggling
true/false).

## 4. Remove `role="menu"` / `role="menuitem"` from site navigation

**The problem:** some themes mark the header navigation with
`role="menu"` and each link with `role="menuitem"`. Those roles mean
"application menu" (like a desktop app's menu bar). A screen reader
then expects arrow-key navigation and announces the links as menu
items, which breaks normal link browsing and confuses customers.

**The fix:** delete the roles. Plain `<nav>` with a `<ul>` of links is
the correct, expected pattern. No CSS is involved — it is a markup
removal in `header.liquid` / the menu snippet.

## 5. Skip link and reduced motion

A skip link (`Skip to content`) lets keyboard users jump past a long
header instead of tabbing through every link on every page. The
`prefers-reduced-motion` block stops animations for customers who have
asked their system for reduced motion — a legal requirement in the EU
under accessibility rules, and basic respect everywhere else.

## 5-step screen-reader Tab test

Run this on the store with a keyboard only (no mouse), and once with a
screen reader if one is available (NVDA on Windows, VoiceOver on Mac).
Five minutes, no tools needed.

1. **Tab from the address bar.** First stop should be the "Skip to
   content" link. Press Enter — focus must jump to the main content,
   not the first header link.
2. **Tab through the header.** Every stop must be announced with a
   meaningful name: "Search, button", "Cart, 2 items, button",
   "Menu, button" — never just "button" or "link". If you hear a bare
   "Menu item", a link has no accessible name: fix it with
   `aria-label` or a `.visually-hidden` span.
3. **Tab through the product page.** Price, variant options, quantity
   and Add to cart must each be reachable and announced. Variant
   buttons must announce their state (selected / sold out).
4. **Open a pop-up (size chart, quick view, cart drawer).** Focus
   must move inside it, Tab must stay inside it, and Escape must
   close it and return focus to the button that opened it.
5. **Tab to the footer and the checkout button.** No keyboard traps
   (a place Tab cannot leave), no invisible focus, no control that
   only works with a mouse. If you can complete a purchase by
   keyboard alone, the store passes.
