# ESN Opportunities Weekly Digest

Google Apps Script that collects messages addressed to `opportunities@esn.org`, archives each qualifying email in Google Drive, and sends a weekly digest with excerpts and archive links.

## What it does

For the previous completed Monday–Sunday period, the script:

1. Searches Gmail for matching threads and checks each message's date.
2. Includes messages addressed to the configured source email, based on their To, Cc, Bcc, and selected delivery headers.
3. Excludes messages whose subject or plain-text body contains a configured keyword (case-insensitive).
4. Saves each included message as an HTML file, reusing an existing archive for the same Gmail message.
5. Creates a digest email with a short excerpt and a link to each archived message.

Archives are stored under `ESN Opportunities Archive/<week>/`. The weekly folder is shared with the configured Drive group as a reader, without a sharing notification; archived files inherit the folder's access. If there are no matching threads or no qualifying messages, no digest is sent.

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
4. Set the Apps Script project timezone under **Project Settings**. Dates and the trigger use this timezone.
5. Run `sendWeeklyDigest()` manually and grant the requested Gmail and Drive permissions. Check the execution log and verify the sent digest and Drive archive.
6. After confirming the configuration, run `createWeeklyTrigger()` once to create or replace the weekly trigger.

## Running and scheduling

- `sendWeeklyDigest()` can be run manually at any time. It always processes the previous completed Monday–Sunday period, not the last seven days.
- `createWeeklyTrigger()` removes existing triggers for `sendWeeklyDigest` and creates one using `triggerDay` and `triggerHour`. Apps Script time-based triggers may run at a time within the selected hour.
- Running the digest repeatedly for the same week reuses existing archived files, but sends another digest email each time.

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
