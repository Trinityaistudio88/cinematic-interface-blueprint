---
name: app-security
title: Check our own app before launch
description: Use before launching or sharing an app, after adding sign-in, payments or uploads, or before installing any third-party skill or plugin.
needs: The code of our own app. Optional: SkillSpector, Strix, Cloudflare security audit skill.
version: 2.0.0
author: Trinity
license: Proprietary
---

# Check our own app before launch

## Goal
Find and fix what could expose people or money, with proof.

## Scope
Only test what we own or have written permission to test. Use test accounts and test data. Agree what is in scope and when.

## Checklist
- **Secrets:** none in code, history, logs or the browser; rotate any that leaked.
- **Sign-in:** limits on attempts; safe reset; sessions expire and can be ended.
- **Access:** as user B, try to read and change user A's records. Check rules in the database and server, not only the screen.
- **Inputs:** validate on the server; safe queries; escaped output; file type and size limits.
- **Money:** prices and totals calculated on the server; duplicate requests handled.
- **Dependencies:** known problems updated; unused packages removed.
- **AI features:** treat outside text as data; limit tools; human approval for actions; spending cap.
- **Data:** collect little, know where it goes, allow deletion, back up and test restoring.

## Report
For each finding: what, how to reproduce safely, impact, severity, fix, retest result. A finding without proof is marked unconfirmed.

## Third-party skills
Read every file. Look for hidden instructions, commands, downloads, network addresses and requests for keys. Scan it. Install nothing that cannot be read.

## Limits
A clean check is not a guarantee. Payments, health or children's data deserve a professional review.

## Tools
Security audit skill (Cloudflare), Strix, SkillSpector.

## Before finishing
- Run the quality checks above and say which passed, which failed and which could not be run.
- Say which tools were actually used and which were not available.
- Tool names come from public posts and were not tested here. Check licence, price and safety first.
