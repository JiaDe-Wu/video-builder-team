---
title: "Reasons assets were rejected at acceptance"
date: 2026-11-01T01:41:29+08:00
lastmod: 2026-11-01T09:06:17+08:00
tags: [ai-dlc, reference]
status: draft
---

# Reasons assets were rejected at acceptance

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: appended automatically by `tools/assets.py reject` |
| v0.2 | 2026-11-01 | Changed for form-first v1.0: states that the rejection reasons here apply to forms "General" by default, and how to mark one that holds only for a certain form |

Appended automatically by `tools/assets.py reject`, one line per entry.

**Applies to forms**: an asset is mostly rejected for a problem of the asset itself (the face does not match, wrong perspective, carries a real name), which has nothing to do with the form of the film, so every entry here is "General" by default, and 1.8, 4.1 and 2.2 must check them when choosing assets. If something is a problem only in a certain form (for example "only suitable as a picture-in-picture talking head, blurry at full screen"), the person accepting writes "Applies to forms: <group name or form short name>" at the end of `--note`.
