# ESN Opportunities Weekly Digest

Google Apps Script that collects approved messages from the internal ESN opportunity groups, archives qualifying messages in Google Drive, and sends a weekly digest.

## Input groups

- Main opportunities: `int-opp@esn.hu`
- Additional submissions: `int-opp-add@esn.hu`

The script discovers candidate messages by their group `List-ID`. This is only a discovery step; recipient fields and Gmail labels are never considered proof of approval or provenance.

**Both source validators are currently fail-closed.** The provided genuine group messages show group-specific `List-ID` values and a Google DKIM signature that covers `List-ID`. A direct To/Cc control did not contain those group headers. A direct message with forged group headers has not yet been tested, so the script does not accept either source until that test establishes a trustworthy validation rule. No digest is sent while no messages pass validation.

Once validated, messages use a shared pipeline that:

1. Applies the configured keyword exclusions.
2. Deduplicates repeated messages and related conversations using Message-ID, References, In-Reply-To, and Gmail thread ID; it does not merge by subject.
3. Prefers the main-group copies when a conversation appears through both groups.
4. Archives included messages and sends one digest.
5. Applies `Digest/Main`, `Digest/Additional`, `Digest/Duplicate`, and `Digest/Processed` labels for observability. Labels are not used to validate provenance.

## Setup

1. Create a Google Apps Script project and add `digester.gs`.
2. In the Apps Script editor, add the **Drive API** advanced service under **Services**. It is required for folder permission management.
3. See or Update the `CONFIG` values:
   - `sourceEmail`: address messages must be sent to.
   - `destinationGroup`: digest recipient. Replace the placeholder before running.
   - `excludeKeywords`: terms that exclude a message; matching is against the subject and plain-text body.
   - `excerptLength`: maximum excerpt length in characters.
   - `driveFolderName`: Drive archive root folder.
   - `driveViewerGroup`: group granted reader access to each weekly folder.
   - `digestSubjectPrefix`: subject line prefix.
   - `triggerDay` and `triggerHour`: scheduled digest day and hour.
4. Set the Apps Script project timezone under **Project Settings**.
5. Run `sendWeeklyDigest()` manually and grant the requested Gmail and Drive permissions. It will not send while both provenance validators remain fail-closed.
6. Configure the weekly trigger only after provenance verification and a successful manual run.

The List-ID values in `GROUP_SOURCES` are based on the provided real group headers. Update them if Google Groups is reconfigured.

## Provenance verification before enabling acceptance

Use Gmail's **Show Original** on:

1. An approved message delivered through each production group.
2. A direct message to the processing mailbox with the group addresses in To/Cc.
3. A direct message to the processing mailbox with forged `List-ID`, `X-BeenThere`, and `X-Google-Group-Id` values matching a group.

Compare the trusted recipient Gmail `Authentication-Results`, the `DKIM-Signature` `d=` domain and `h=` signed-header list, and the group-specific List-ID. A visible group header is insufficient. If a direct forged message can obtain a passing `esn.hu` signature covering the forged List-ID, do not enable header-based acceptance; use a stronger trusted ingress marker instead. Only enable a validator after the forged-header control is rejected by the exact verification rule.

The accepted group message tests should also confirm both groups independently. The direct To/Cc tests, forged-header tests, missing/ambiguous evidence tests, same-message and related-reply deduplication tests, and similar-subject separation tests should be recorded before production scheduling.

## Tests

Run the local conversation-deduplication tests with:

```text
node tests/deduplication.test.js
```

These tests cover cross-source duplicate messages, related replies, same-source threads, similar subjects, source discovery, and the fail-closed provenance gate. They cannot establish real Google Groups provenance; use the manual Show Original checks above for that.

## Running and scheduling

- `sendWeeklyDigest()` processes the previous completed Monday–Sunday period.
- `createWeeklyTrigger()` removes existing triggers for `sendWeeklyDigest` and creates a weekly trigger using `triggerDay` and `triggerHour`.
- Gmail labels are organizational only. They are applied after provenance validation and are not used to skip or accept messages.

## Requirements and access

- The executing Google account needs access to the relevant Gmail messages and permission to create folders and files in Drive.
- The account must be allowed to share the weekly archive folder with `driveViewerGroup`.
- The Advanced Drive API service must be enabled in the Apps Script project.
- Individual files are not separately shared; their access follows the weekly folder's permissions.

## Files

- `digester.gs` — digest generation, Gmail filtering, Drive archiving, and trigger setup.
- `README.md` — setup and operational documentation.

## Credits
- [Intial version from Valearia (ESN BG) - 2026.08.31](https://discord.com/channels/1062096244392071258/1543905486829781043/1543905486829781043)
- Recent contributor: Áron Falus (rcmdkick)
