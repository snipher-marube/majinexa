# Accessibility checks

## Keyboard route

Press Tab at the top of the page to reveal **Skip to main content** or **Ruka hadi maudhui makuu**. Press Enter to bypass the banner. On the sign-in screen, the next Tab reaches the username field. To change language instead, tab past the link and activate **Kiswahili** or **English**. Shift+Tab returns to the link.

After signing in, focus moves to the signed-in message. After signing out, focus returns to the username field. **Check again** keeps focus while checking connectivity. The status appears beside the button.

## Evidence from 21 December 2026

The sign-in checks used synthetic session and service responses in Linux Chromium 156.0.8078.129. The browser viewport was 320 by 640 CSS pixels. No real credentials were used.

| Check | Observed result |
| --- | --- |
| Retry with Enter | Before the change, focus moved to the document body. After the change, it stayed on **Kagua tena** |
| Keyboard and language | Playwright activated the skip link, checked the document language and followed both credentials to the submit and retry controls. Neither language caused horizontal page scrolling |
| Session change | Playwright verified focus on **Signed in** and then **Username** after sign-out |
| Screen reader | Orca 51.2 in an isolated virtual desktop reported the skip link, banner, main content, **Akaunti ya taasisi**, **Jina la mtumiaji**, **Nenosiri**, **Ingia** and **Kagua tena**. Its speech output selected Swahili for the translated controls |

Orca output was inspected as text. Pronunciation, audio clarity and touch navigation still need user review. These checks cover selected tasks and do not establish accessibility conformance.

## Repeat and extend

From the frontend directory with the [test environment](testing.md) available, run `pnpm exec playwright test e2e/home.spec.ts`. For manual checks use a fresh browser profile, synthetic records and a screen reader. Keep real session details out of recordings.

1. Follow the keyboard route in each language. Check focus visibility, password masking, validation messages and recovery from an incorrect password.
2. On a physical phone with TalkBack or VoiceOver, repeat the [field exercise](../guide/field-guide.md). Check zoom, large text, portrait and landscape layouts, and switching users after reconnecting.
3. With a keyboard and screen reader, compare map markers to the asset list. Open a work order, close the report dialog and confirm focus returns to the initiating control. Check the same tasks in [Kiswahili](../guide/kiswahili.md).
4. Record device, operating system, browser, assistive technology, language, revision, task, expected and observed result, and any workaround. Track blocking issues and repeat after fixes.
