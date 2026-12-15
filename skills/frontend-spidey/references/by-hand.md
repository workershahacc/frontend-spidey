# What only a person can check

frontend-spidey reads pages at fixed sizes in Chromium and never clicks or types. Do these by hand on a real phone (ideally one iPhone and one Android) and a laptop.

## On a phone

- [ ] Open the menu. Does every link fit, can it scroll, does it close with one tap?
- [ ] Open every dropdown, modal, tab and accordion. Does it fit the screen? Can it be closed?
- [ ] Fill in every form. Does the keyboard cover the field or the submit button? Is the right keyboard shown (email, number, phone)? Are error messages visible?
- [ ] Turn the phone sideways.
- [ ] Set the phone's text size to large. Does anything overlap or get cut off?
- [ ] Turn on dark mode. Does the site stay readable (or deliberately stay light)?
- [ ] Use the site with one thumb: can you reach the main actions?
- [ ] On iPhone Safari: does anything sit under the address bar or the home indicator? Does a full-height section (`100vh`) jump when the address bar hides? (Use `100dvh`.)
- [ ] Swipe carousels and sliders. Do they move the page sideways too?

## On a laptop

- [ ] Hover every link and button: is there a visible hover and focus state?
- [ ] Use the keyboard alone (Tab, Enter, Escape): can you reach and leave everything?
- [ ] Zoom the browser to 200%: does the layout still work?
- [ ] Resize the window slowly from wide to narrow: does anything break between the sizes checked?

## Everywhere

- [ ] Empty, loading and error states: a new account with no data, a slow connection (browser dev tools, "Slow 4G"), a failed request.
- [ ] Pages behind sign-in, and each role (admin, member, guest).
- [ ] Copy: spelling, consistent words for the same thing, no placeholder text left.
- [ ] Emails the app sends: do they match the brand?
