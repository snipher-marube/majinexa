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

## Linked breakdowns and work orders

On 21 December 2026, Playwright exercised synthetic viewer records in Chromium at 320 by 720 CSS pixels. Both languages lost focus when the **Show all breakdowns** button disappeared. Focus now returns to the open breakdown summary. The work order results have a translated region name.

1. Select an asset with a work order linked to a breakdown. Activate **Work orders** or **Maagizo ya kazi** with Enter.
2. From the open summary, press Tab to reach the linked report. Press Enter to open it, then Enter again on **Show all breakdowns** or **Onyesha hitilafu zote**.
3. Confirm focus returns to **Breakdown reports** or **Ripoti za hitilafu**. Tab through the incident history to **View linked work orders** or **Angalia maagizo ya kazi yanayohusiana**.
4. Press Enter. Focus moves to the named work order results. Tab to the button that clears the filter, press Enter and check that the results retain focus.

Repeat with `pnpm exec playwright test e2e/map.spec.ts -g "keyboard follows"` from the frontend directory. Both routes passed without horizontal page overflow. The automated checks cover browser focus and accessible names. Speech and touch navigation require separate device tests.

## Draft review and correction

On 22 December 2026 both keyboard routes passed in Chromium. Use a synthetic manager account with three saved registrations at 320 by 720 CSS pixels. Repeat in English and Kiswahili. Before the fix, opening review left the uploads heading unfocused in both languages.

1. Activate **Review drafts** or **Kagua rasimu** with Enter. Focus moves to the upload summary heading. With no drafts selected, Tab reaches the first batch checkbox and then the edit button.
2. Check that the edit, send and discard controls describe the corresponding record. Press Enter on **Edit draft** or **Hariri rasimu**. The page heading identifies the asset code and organization. Press Tab to reach the asset name.
3. Enter spaces and press Enter twice, returning to the field with Tab between attempts. Each rejection focuses the error above the form. Correct the name and submit. Focus moves to the finish button. Its accessible description confirms the draft was saved on this device.
4. Activate **Finish collection** or **Maliza ukusanyaji**. Focus returns to main content. Reopen review to see the saved draft. Cancelling an edit also returns to main content.

From the frontend directory run `pnpm build` followed by `pnpm exec playwright test -c playwright.pwa.config.ts -g "keyboard draft"`. The full PWA suite also checks the inspection and breakdown edit buttons. Verify actual announcements and touch navigation separately on representative devices.

### Check draft announcements with Orca

On 22 December 2026, Orca 51.2 with Chromium 156.0.8078.129 on Linux generated the expected English and Kiswahili announcements at 320 by 720 CSS pixels. The earlier flow sometimes announced the finish button before the status message or skipped the button. Focusing the button directly and referencing the confirmation as its description produced both phrases together.

Run `make draft-speech-check` from the repository root on Linux after frontend setup. Use a machine with Chromium, Xvfb, xauth, xdotool, D-Bus, GSettings, AT-SPI, Orca and Speech Dispatcher. Set `CHROMIUM_PATH` if the executable is not named `chromium`. Keep port 4178 available. This optional check uses the production preview and synthetic registrations.

The command creates a temporary home and a private display and session bus. In that profile it disables automatic reading of the whole page on load so focus events can be checked separately. It runs both keyboard routes one at a time. The isolated session uses xdotool to send Tab through the desktop so Orca receives native navigation events. A one-second pause after each Tab gives the reader time to announce the new control. The standard PWA suite continues to use Playwright keyboard input. The reader's debug file can contain form values. Keep real accounts and records out of the test. The temporary directory is removed on exit.

For each language the check reads Orca's speech text in order. It looks for the review heading, the edit action and the selected pump code. The editor heading must repeat that code. The name field must be announced again after each of two validation errors, followed by the finish button and its save confirmation. A missing phrase fails the check even if Chromium reported correct keyboard focus.

If a check fails, first repeat the keyboard route above. Verify the installed Orca settings schema, speech output format and translated labels before changing the expectations. No audio is evaluated. Check pronunciation, interruptions, default automatic page reading and touch controls with users separately.

## Repeat and extend

From the frontend directory with the [test environment](testing.md) available, run `pnpm exec playwright test e2e/home.spec.ts`. For manual checks use a fresh browser profile, synthetic records and a screen reader. Keep real session details out of recordings.

1. Follow the keyboard route in each language. Check focus visibility, password masking, validation messages and recovery from an incorrect password.
2. On a physical phone with TalkBack or VoiceOver, repeat the [field exercise](../guide/field-guide.md). Check zoom, large text, portrait and landscape layouts, and switching users after reconnecting.
3. With a keyboard and screen reader, compare map markers to the asset list. Open a work order, close the report dialog and confirm focus returns to the initiating control. Check the same tasks in [Kiswahili](../guide/kiswahili.md).
4. Record device, operating system, browser, assistive technology, language, revision, task, expected and observed result, and any workaround. Track blocking issues and repeat after fixes.

## Responsive register and popovers

Open **Filter by coordinates**, **Export assets** (managers only) or **API documentation** with Enter. Focus should move to the first field or link. Press Escape or use **Close** (**Funga**) to return focus to the opening button. Clicking outside also dismisses the panel. Browsers without native popovers show expandable sections.

The Chromium register test checks 12 widths from 280 to 2560 CSS pixels in English and Kiswahili, including a short landscape viewport. It checks page overflow, panel bounds, accessible names and keyboard focus. For a physical device check, open the coordinate filter, show the on-screen keyboard, rotate the device and verify you can reach every field and close the panel.
