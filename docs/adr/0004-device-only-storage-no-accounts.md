# Device-only storage, no accounts

Status: accepted

## Context

The players are young children on one shared iPad. A server or accounts would mean collecting children's data and carrying privacy and security duties.

## Decision

Progress is stored on the device only. There are no accounts, no server and no children's data collected. The app is a static site that works offline after first load.

## Consequences

- Progress does not follow a child to another device, and is lost if the browser's site data is cleared. Backup or export is not decided yet.
- Only nicknames are used; real names never enter the data.
- The adult view cannot be reached remotely; grown-ups use the iPad.
- Adding accounts or analytics later would reverse this decision and needs a new ADR.
