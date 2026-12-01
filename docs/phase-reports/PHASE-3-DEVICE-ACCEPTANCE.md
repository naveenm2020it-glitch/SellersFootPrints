# Phase 3 — Pixel 7a Device Acceptance

**Status:** BLOCKED — waiting for an owner-approved preview build of the Phase 3 branch  
**Target device:** Google Pixel 7a  
**Target OS:** Android 17  
**Target browser:** Chrome 158.0.8127.92  
**Required build:** Phase 3 branch commit `f04872dcba906d7ceb33937d469b7e59b1446c4a` or a later reviewed commit

Do not use the current production/main build for this acceptance. It must be a preview build containing the Phase 3 implementation under review. No deployment is authorized by this checklist.

Use only an empty workspace and synthetic test data. Do not import real NSE reports or personal market data for acceptance.

## A. Storage and persistence

- [ ] Open the Phase 3 preview on the Pixel 7a and navigate to **Settings → Storage and privacy**.
- [ ] Confirm the page loads without an error and shows estimated storage usage/quota or an explicit unavailable state.
- [ ] Confirm the persistence status is clearly shown.
- [ ] If the browser offers a persistence request, trigger it once and confirm the UI reports granted, denied or unsupported accurately.
- [ ] Reload the app and confirm the storage page still opens.

**Evidence:** record the preview URL, build commit, device/browser versions, persistence result and any error text. Do not record private files or market data.

## B. Encrypted backup and restore

- [ ] Select at least one backup data group.
- [ ] Enter and confirm a temporary test passphrase of at least 12 characters. Do not reuse a personal password.
- [ ] Export the backup and confirm Chrome completes a download with the `.sfpbackup` extension.
- [ ] Confirm the passphrase field is cleared after export.
- [ ] Select the downloaded backup and restore it with the correct passphrase. Confirm the success message appears and existing workspace data is not overwritten.
- [ ] Attempt the same restore with an incorrect passphrase. Confirm it fails with an error and does not report a successful restore.
- [ ] Confirm the downloaded backup is outside browser-managed storage and must be deleted separately if no longer wanted.

**Evidence:** record pass/fail and the displayed result. Do not upload the backup file or passphrase to GitHub, chat, or any remote service.

## C. Deletion and receipt

- [ ] In the empty test workspace, enter the exact clear confirmation phrase shown by the app.
- [ ] Run **Clear all application market data**.
- [ ] Confirm the success message states that model configurations and app preferences are preserved.
- [ ] Download the deletion receipt and confirm Chrome completes the download.
- [ ] Confirm the receipt file is outside the app's browser-managed storage and must be deleted separately.

**Evidence:** record pass/fail and the receipt's displayed operation type/counts only. Do not upload a receipt if it contains private metadata.

## D. Offline restart

- [ ] With the preview installed/cached, enable Airplane mode.
- [ ] Fully close the PWA/browser tab, then reopen the installed app.
- [ ] Confirm the app shell and Storage and privacy page open without a network connection.
- [ ] Disable Airplane mode and confirm the app returns to its normal online state.

**Evidence:** record whether the app reopened and whether any error appeared.

## E. Release-blocking checks that require a desktop or controlled test environment

- [ ] Runtime network review with synthetic data during backup, restore and deletion; verify no user data or derived records leave the browser.
- [ ] Inspect browser storage and service-worker cache to confirm only expected local records and static app assets are present.
- [ ] Measure peak memory and completion time for the maximum supported backup/restore sizes on the target device.
- [ ] Confirm multi-tab recovery and database-upgrade blocking with two open app contexts.

Quota exhaustion, hostile archive inputs, interrupted operations, transaction rollback, schema validation and service-worker cache allowlisting are covered by synthetic automated tests in CI; do not try to exhaust the phone's real storage manually.

## Result

- **Preview commit tested:** pending
- **Storage/persistence:** pending
- **Encrypted export/restore:** pending
- **Wrong-passphrase rejection:** pending
- **Deletion/receipt:** pending
- **Offline restart:** pending
- **Runtime network review:** pending
- **Large backup memory/performance:** pending
- **Overall device acceptance:** NOT RUN

Phase 3 must remain open until the required manual and runtime checks have evidence. A green CI run is not a substitute for this device acceptance.
