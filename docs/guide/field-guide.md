# Field guide

[Muhtasari kwa Kiswahili](kiswahili.md) · [Set up a local account](../development/setup.md#first-manager) · [Solve a problem](../development/troubleshooting.md)

[First session](first-session.md) · [Status guide](glossary.md) · [Reports and downloads](reports.md) · [Task directory](tasks.md)

## From an empty register to a work order

Use this walkthrough with a synthetic organization. It creates persistent development records. The examples do not describe real infrastructure.

1. Sign in as a manager and check the organization above **Water assets**. Choose **Breakdowns**. If the register is empty, MajiNexa opens registration first.
2. Enter the sample below. Select **Register asset**. The breakdown form should open for the newly saved asset.
3. Choose a past local observation time and **Leak or burst**. Enter “Split pipe near outlet” and select **Report breakdown**. The report starts as **Reported**.
4. Choose **Plan work for this report**. Check the report number, select **Urgent** and enter “Inspect the pipe and replace the damaged section”. Select **Create work order**.
5. Select **Breakdown report #** on the saved order. Confirm that the original description appears. **Show all breakdowns** returns to the full history.
6. Expand **Status updates** to record progress. Only mark a real incident resolved after confirmation. Look at the asset row again. Its operating status is still the value entered at registration.

| Registration field | Synthetic example |
| --- | --- |
| Asset name and code | Training borehole, BH-TRAIN-01 |
| Type and status | Borehole, Limited service |
| Owner and operator | Example County, Training Team |
| Latitude and longitude | -1.29, 36.81 |

Choose another code for a repeated exercise. Codes are unique inside the organization. The form asks for latitude first. A GeoJSON point lists longitude first.

## Check service status

Managers and viewers can open **Water assets** and select **Operational**, **Limited service**, **Out of service** or **Unknown** under **Service status**. Try **Limited service** after registering the sample borehole.

- Counts include every register page in the current organization. [Coordinate filters](#find-assets-by-location) and [administrative boundaries](#administrative-boundaries) narrow the totals.
- Each percentage divides that status count by the total, including unknowns. A dash means there are no assets. The figures describe recorded status at refresh time. They do not measure uptime or confirm water quality.
- Select a status to see matching rows. **Show map** plots the current page. Open a row to [check linked work](#check-linked-work) or review its status history.
- **All statuses** restores the list while keeping geographic filters. Use **Refresh** after changes by another team member.

[API count definitions](../interoperability/api.md#service-status-counts) · [Kiswahili](kiswahili.md#hali-ya-huduma)

## Export assets

1. Sign in as a manager. Verify the organization above **Water assets**. Use [Compare areas](#compare-areas) or [coordinate filters](#find-assets-by-location) and select the service, incident or repair states you need.
2. Expand **Export assets** beside the map controls. Check the matching count. The file includes all matching pages as of the download request. Refresh first if other managers have edited the register.
3. Choose **Assets · CSV** for a spreadsheet or **Assets · GeoJSON** for a map. Both contain exact locations. Keep files on approved devices and share only with authorized recipients. Signing out cannot recall a downloaded copy.

Under **Open data**, select **Approved summary · JSON** to download the reviewed organization totals. Filters only affect the precise asset files. Check the summary date, attribution and reuse terms before sharing. If no version is active, consult the [operator procedure](../interoperability/api-policy.md#open-data-publication-controls). Refresh the register if a saved link stops working.

For boundary polygons use [Administrative boundaries](#administrative-boundaries). For dated activity totals use [Institutional report](#generate-an-institutional-report).

For water point exchange, review the [WPdx assessment](../interoperability/wpdx.md) before preparing any files. Try the synthetic [CSV](../examples/assets.csv) and [GeoJSON](../examples/assets.geojson) examples. See [field definitions](../interoperability/api.md#asset-exports) and [Kiswahili instructions](kiswahili.md#pakua-vifaa).

## Generate an institutional report

1. Confirm the organization above **Water assets**. For a local report, [select a boundary](#compare-areas) first.
2. Choose **Institutional report**. The initial period runs from the first day of the current UTC month through today. If a boundary is selected, check **Coverage** to use that area or the entire organization. Coordinate and status filters do not apply.
3. Set **From** and **Through**, then choose **Generate report**. Both dates are included. Today's figures stop at the generation time printed on the report.
4. Check the heading, dates and totals. **Print report** opens the browser print dialog. Choose a printer or Save as PDF if available. Keep copies within authorized channels. **Close** returns to the register.

The report counts inspections and breakdowns by recording date, even when the field observation was earlier. Orders use creation time. Each incident resolved or order completed during the period counts once, even after reopening. For example, a February completion of a January order contributes to February completions and January orders created. These are activity totals. Use the [maintenance dashboard](#review-maintenance-performance) for the current completion share.

[Example report using synthetic data](../examples/institutional-report.pdf) · [API definitions](../interoperability/api.md#institutional-report) · [Kiswahili](kiswahili.md#ripoti-ya-taasisi)

## Compare areas

Managers and viewers can choose **Water assets → Compare areas**. If there are no rows, a manager can [import a boundary](#administrative-boundaries). Each row shows the full area across all register pages, independent of your current filters.

![Two sample districts, one with limited service and one with an operational asset](images/area-comparison.png)

1. Select an area row to clear the coordinate, service, incident and repair filters and open that area's dashboard. To keep the three status filters, use **Select boundary** instead.
2. Check [service status](#check-service-status), [incidents](#review-incident-reports) and [maintenance](#review-maintenance-performance). **Show map** displays the outline and current page of assets.
3. Choose **All areas** to remove the boundary. Use **Refresh** to check for changes by other team members.

Points on a boundary count inside it. A shared edge or overlapping polygons can place an asset in multiple rows. For the organization total, clear geographic filters and use the service summary. [Kiswahili](kiswahili.md#linganisha-maeneo) · [API](../interoperability/api.md#administrative-boundary-exchange)

## Review incident reports

Under **Water assets → Incident reports**, managers and viewers can check the current state of every breakdown in the selected organization, area and service status. Counts cover all dates and pages. Two reports on a single pump count twice here and produce one asset row.

1. Select **Reported**, **In progress** or **Resolved**. Open an asset row or map marker to read matching breakdowns. The map shows the current page.
2. Select **View linked work orders** to [check repairs](#check-linked-work). **Show all breakdowns** expands the history for that asset.
3. Choose **Any incident status** to include assets with no reports. To clear the service filter too, use **All statuses**.

A manager’s [incident update](#track-a-breakdown) refreshes the counts. An asset leaves the filtered list when its last matching report changes state. Choose **Refresh** for changes made by others. [API definitions](../interoperability/api.md#incident-counts) · [Kiswahili](kiswahili.md#taarifa-za-hitilafu)

## Review maintenance performance

Open **Water assets → Maintenance** as a manager or viewer. The summary covers all dates and pages for the current organization, geographic area and service status. With an [incident filter](#review-incident-reports), only orders linked to matching breakdowns count.

1. Select **Requested**, **In progress**, **Blocked** or **Completed**. Open an asset row or map marker to see the matching work orders. Multiple orders can share an asset.
2. Expand [Repair history](#record-a-repair) or choose the [linked breakdown](#check-linked-work). **Show all work orders** clears the filter inside this asset.
3. **All repair states** clears the dashboard repair filter and keeps other selections. To include standalone orders, select **Any incident status** too.

Open orders include requested, in-progress and blocked work. If two of five orders are completed, the dashboard shows three open and 40% completed. Average time runs from order creation to the latest completion among currently completed orders, including waiting time. Reopening an order removes it from the average until completed again. A dash means there is no denominator or completion time. Confirm service restoration separately.

[API definitions](../interoperability/api.md#maintenance-performance) · [Kiswahili](kiswahili.md#utendaji-wa-matengenezo)

## Find an activity

Choose a row with a chevron to expand the asset. **Back to asset** returns keyboard focus to that row and keeps your panels open. Compare the [desktop register](images/register-desktop.png) and [phone register](images/register-mobile.png) with synthetic manager data.

With multiple assets, use the selector above the list or expand a row. The selector follows the visible page and filters. With one asset it selects that asset automatically. Clear filters or change pages if a record seems missing.

| Shortcut | What it opens | What stays independent |
| --- | --- | --- |
| Inspections | Condition, findings and measurements | A poor condition can coexist with working service |
| Breakdowns | Incident reports, progress notes and reopening | A resolved report leaves asset status unchanged |
| Work orders | Requested tasks and optional report links | Creating a request does not assign staff or confirm a repair |

Managers can write records. Viewers can read histories and follow links. For access changes see [roles and accounts](roles.md).

## Register an asset

Sign in as a manager, choose an organization and select **Register asset**. Enter a unique code, classification, institutional owner and operator, reported condition and decimal coordinates. Open a row to review its history or change its status. Viewers can inspect assets and history. Changes require a connection. Use synthetic records in development.

### Find assets by location

Select **Show map** to see markers for the current register page. Pan or zoom, then choose **Search this area** to search all assets in the active organization within that window. Select a marker to open its record. Use **Clear area** to remove the filter. **Filter by coordinates** works without a map. The default view uses a geographic grid. See [map configuration](../development/setup.md#map-background) for optional background tiles.

### Administrative boundaries

In a development organization, open **Administrative boundaries** as a manager. Import the [synthetic GeoJSON example](../examples/sample-boundary.geojson) once. Select **TEST-01** to filter the list, then **Show map** to inspect the outline. **Download GeoJSON** exports the selected boundary. **All areas** clears the selection. The example rectangle has no official standing.

## Preview the offline shell

Run `make setup`, then `make backend`. In another terminal run `make pwa` and open http://127.0.0.1:4178. Wait for the service worker to activate before testing offline reload. Use the browser install action where supported. The normal Vite development server does not install a worker.

The shell and language preference are available offline. The register requires a live session. A disconnection can discard unsaved input. Reconnect and check recent changes before submitting again. Always sign out while online before handing over a shared device.

### Collect new assets offline

1. While online, sign in as a manager, select your organization and choose **Field mode**.
2. Keep that tab open when leaving coverage. Enter a new asset and select **Save on device**. Wait for the confirmation before entering another.
3. Select **Finish collection**. Reconnect and sign in with the same account and organization.
4. Select **Review drafts** and **Send to register** for each verified record. Temporary failures trigger up to two retries. If sending still fails, review access and connectivity and retry from that same draft.

Choose **Stop upload** at the top of the queue to stop waiting or cancel the next retry. The server may already have saved the asset. Check the register by asset code and retry using the same saved draft. Creating another draft assigns a different operation ID.

If the register accepted the draft but the device could not remove it, check browser storage access and resend the same draft to finish cleanup. Keep site data intact. Contact the operator if the warning persists.

Field mode allows up to 100 pending drafts per account and organization in this browser. Send reviewed drafts to make room. If the browser runs out of space, keep the unsaved form open, free space without clearing site data and retry. Switching tabs closes draft review. Reopen it online to continue.

If a draft changes or disappears before its turn, the batch stops and the review closes. Earlier uploads may have succeeded. Reopen **Review drafts**, check the register and compare observation times with the asset history before re-entering anything. Select the remaining drafts again. If the editor reports the change, choose **Cancel** to return to the register.

If the queue reports unverified drafts, stay on the same browser profile and origin. Select **Recheck drafts** online after access or the original key has been restored. If the warning persists, contact your operator before re-entering records. Keep site data intact to avoid losing unsent work.

A saved draft survives a reload on the same browser profile and origin. Starting another field session or opening saved data requires a connection. Clearing site data can destroy pending drafts. Use synthetic records until institutional device policies have been approved.

### Correct a saved draft

1. Connect as the original manager, select the original organization and open **Review drafts**. Choose **Edit draft** (**Hariri rasimu**) on a registration, inspection or breakdown. This closes the queue and clears batch selections.
2. Keep the tab visible. You can disconnect once the editor opens. Check the asset code and local observation time. A report stays on its original asset and keeps its record type.
3. Choose **Save changes** (**Hifadhi mabadiliko**) and wait for confirmation. Correct any flagged fields. **Cancel** (**Ghairi**), hiding the tab or reloading before saving loses unsaved changes. If another tab changed the draft, reopen review for the latest copy.
4. Choose **Finish collection**, reconnect and reopen review before selecting drafts to send.

A direct validation rejection on the first send allows correction. If the upload history is uncertain, including drafts saved by older versions, check the register first. Retry the unchanged draft to recover an accepted write. A retry can create the record if the earlier attempt never reached the register. If the details need correction, ask your operator to reconcile them before sending or entering another record.

### Send selected drafts

1. Reconnect with the original account and organization. Choose **Review drafts**. Check each record, including the asset code, observation time and measurements where applicable.
2. Tick **Include in batch** beside each verified record. Check the count on **Send selected** and press it once. Changing the attention filter clears selections. **Send to register** still sends one draft.
3. Keep the tab visible. Uploads run one at a time in the displayed order. A validation rejection leaves that record for review and the next selected draft can proceed. A connection failure after retries, denied access, server delay, conflict or device cleanup failure stops the batch.
4. Check the [upload counts](#check-draft-uploads) and remaining selections before continuing. **Stop upload** cancels further attempts. Earlier successes remain recorded. The current request may have reached the server. Verify the register and retry using the same draft.

### Check draft uploads

Reconnect as the original manager and select **Review drafts**. **Uploads this review** shows the current review for this account and organization. Use **Show drafts needing attention** to isolate failed, stopped or partially completed uploads. Check the register before retrying a saved draft.

| Status | What it means |
| --- | --- |
| Pending | Waiting for confirmation, including new and stopped uploads |
| Failed | The last send failed. Check the warning, access and connection before retrying |
| Completed | The server accepted the submission and the browser removed the draft |
| Accepted · cleanup pending | The server accepted the record but local removal failed. Restore storage access and resend the same draft |
| Unverified draft warning | The browser cannot read these drafts. Use **Recheck drafts** after restoring access |

The counts exclude discarded drafts. Unverified drafts and cleanup warnings appear separately. Closing, hiding, rechecking or reloading the review resets these session counts. Unsent saved drafts remain on the device. Use the register for lasting confirmation.

## Field inspections

While online, open a water asset and expand **Field inspections**. Managers enter the local observation time, select a physical condition and describe the findings. Keep personal details out of the notes. Select **Record inspection**. Members can read the history in observation order, newest first.

Inspection entries are append-only. An assessment leaves the operating status unchanged. After an interrupted submission, retry the unchanged form in the same panel. If you closed it, check the history before submitting again.

### Inspect an asset offline

1. While connected, sign in as a manager and select an existing asset in **Choose an asset on this page**. Choose **Offline inspection** beside the asset code. Confirm the code and organization in the heading before leaving coverage.
2. Keep that tab open. Enter local observation time, condition and findings. Avoid personal details. Optional measurements and a record code follow the online form. Leave unmeasured readings blank.
3. Select **Save on device** and wait for confirmation. Further observations in this tab belong to the same asset. Registrations, inspections and breakdowns share the 100-draft limit. Switching assets requires a new online preparation.
4. Select **Finish collection**. Reconnect using the same account, organization and browser profile. Open **Review drafts**, check the code, timestamp and findings, then choose **Send to register**. Reconnection alone sends nothing.
5. Confirm the observation in **Field inspections**. If interrupted, resend the same saved draft. Re-entering it creates another operation. Saving an inspection leaves service status unchanged.

A saved draft survives reload. Reloading offline ends the prepared form, so reconnect before starting another observation. Keep the device clock and time zone accurate.

### Prepare an inspection round

1. While online as a manager, open **Inspection round**. Select an asset in **Choose an asset on this page**, check its code and choose **Add to round**. Repeat across register pages. Use **Remove from round** to correct the list.
2. Check the stops in order and choose **Start offline round**. The separate **Offline inspection** shortcut prepares only the currently selected asset. Keep the prepared tab open.
3. At each stop, choose **Asset to inspect** and confirm the code in the heading. Enter the observation and choose **Save on device**. Wait for confirmation before changing assets. If prompted about unsaved changes, cancel to continue editing or confirm to discard those edits.
4. After the last visit choose **Finish collection**. Reconnect, open **Review drafts**, check each asset code and send the observations individually or [as a reviewed batch](#send-selected-drafts). Confirm each entry in the corresponding inspection history.

A round can list up to 100 distinct assets. The shared device queue holds 100 pending drafts per account and organization, including earlier registrations and repeated visits. Check available space before departure. Reloading or finishing ends the in-memory round. Saved drafts remain available for online review. To prepare more stops, reconnect and build a new list.

## Report a breakdown

While online, open an asset and expand **Breakdown reports**. Managers can enter the local observation time, select a category and describe the failure and service impact. Leave out personal details. Select **Report breakdown**. Members can review the history, newest observation first.

Reporting leaves the operational status unchanged. Update it separately when appropriate. After a connection failure, retry the unchanged form in the same panel. If you closed the asset, check the history before submitting again.

### Save a breakdown offline

1. While online, select the asset and choose **Offline inspection**, or [prepare an inspection round](#prepare-an-inspection-round). Keep the tab open.
2. At the site, confirm the asset code. Under **Record type** choose **Offline breakdown**. Save any unfinished inspection first. Confirming the discard prompt clears unsaved fields.
3. Enter the local observation time, category and description. Include measured values or a record code if available. Leave personal information out. Choose **Save on device** and wait for confirmation.
4. Reconnect with the original account and organization. Open **Review drafts**, check the asset, category and time, then select **Send to register**. Verify the report in **Breakdown reports**. After an interrupted upload, retry that same draft.

**Saving locally sends no alert.** The team cannot see a pending draft. Use your established escalation channel for urgent issues. A submitted report starts as **Reported**. Service status changes, incident progress and work orders require separate online actions.

## Track a breakdown

Open **Breakdown reports** on an asset and expand **Status updates** under a report. Members can read the timeline. Managers can select **In progress** or **Resolved**, explain the change without personal details and select **Update incident**. To reopen a resolved report, choose **In progress** and explain why.

If another manager has updated the incident, review the refreshed history and choose the next status again. The asset’s operating status is managed separately.

## Add supporting evidence

As a manager, expand **Supporting evidence (optional)** when recording an inspection or breakdown. Enter measured flow in litres per minute and pressure in kilopascals. Leave unmeasured values blank. Zero records a measured zero.

You can also enter an internal record code such as `LOG-42`. Keep the original record with the operator. Avoid personal identifiers and links. Members of the organization can read these entries in report history. The forms accept evidence at creation only and do not upload files.

## Create a work order

While online, open an asset and expand **Work orders**. Managers can select **Routine** or **Urgent**, describe the work without personal details, and choose **Create work order**. Members can review the list, newest first.

To link a specific breakdown, open **Breakdown reports** and select **Plan work for this report**. Confirm the report number above the form. **Remove link** keeps the request standalone. Creating an order leaves both the incident and asset status unchanged. Priority does not send an alert or assign a worker.

After a connection failure, retry the unchanged form in the same panel. If you left the asset, check its order list before submitting again.

## Assign a work order

1. Open **Work orders** and expand **Assignment** under the correct order. New orders start unassigned.
2. Verify the person’s account ID in **Members**. Select the matching ID under **Responsible member**. Both active managers and viewers are eligible in the current design. Use the member paging controls for a long roster.
3. Enter a short operational reason such as “Scheduled site visit”. Keep private contact details out of the note. Select **Save assignment**.
4. Check the newest entry under **Assignment history**. Confirm receipt separately. The app sends no notification and records no acceptance.

To hand over responsibility, choose another member and enter a reason. Choose **Clear assignment** to leave the order unassigned. If someone else changed the order, review the latest history before trying again.

Members can see **Assigned to you** on their own orders. Assignment grants no extra permissions. Removing membership or replacing a role clears the current link. A new grant requires a new assignment. If an account becomes inactive, review affected work and choose another person.

## Record a repair

1. Open **Work orders** on the asset and expand **Repair history** on the relevant order. Members can read updates newest first.
2. As a manager, choose **Repair status** and enter a **Repair note** such as “Waiting for a replacement seal”. Keep personal details out of notes. Select **Record repair update**.
3. Check the newest entry. If another manager changed the order, review the assignment and latest update before retrying.

Choose **Reopen · In progress** and explain why if completed work needs another visit. Completion leaves the linked breakdown and asset status unchanged. Confirm service separately before updating either record.

## Check linked work

1. Open **Breakdown reports** on the asset. Choose **View linked work orders** under a report. The report number above the results identifies the filter. An empty list means no orders link to this report.
2. Expand **Repair history**. Managers can match **Assignment revision** to the numbered entry in [assignment history](#assign-a-work-order). Revision zero means nobody has made a manual assignment yet. Membership removal can clear a grant without another manual revision.
3. **Recorded by** identifies the account that saved the note. Confirm who performed the repair separately.
4. Choose the **Breakdown report** number on the order to [check incident progress](#track-a-breakdown). Use **Show all breakdowns** and **Show all work orders** to clear the respective filters.

Viewing linked orders leaves the creation form unchanged. To create a linked order, choose [Plan work for this report](#create-a-work-order).

## Transfer organization records

As a manager, verify the organization under **Water assets**. Open **Export assets** and choose **Organization records · ZIP**. This includes every area and all recorded maintenance history even when filters are active. For a filtered list use [CSV or GeoJSON](#export-assets).

Check the [manifest and related files](../interoperability/standards.md#portable-register-version-1) before handing over the archive. It contains exact coordinates and notes that may identify people. Use approved encrypted storage and transfer channels. The ZIP itself is unencrypted. Confirm the recipient and deletion plan. Summary publication approval does not authorize sharing this archive.
