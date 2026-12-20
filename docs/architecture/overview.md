# Overview

One Django service owns transactions across modules. React consumes versioned JSON over a proposed same-origin gateway. Split services only after measuring contention.

```mermaid
flowchart LR
  Browser --> Gateway --> Django --> PostGIS
  Browser -. planned .-> IndexedDB
```
