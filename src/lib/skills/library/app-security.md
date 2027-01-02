---
name: app-security
title: Check our own app before launch
description: Use before launching an app, or before installing a third-party skill or plugin.
needs: The code of our own app. Optional: SkillSpector, Strix, Cloudflare security audit skill.
version: 1.0.0
author: Trinity
license: Proprietary
---

# Check our own app before launch

## Our app
Only test what we own or have written permission to test. Check sign-in, database access rules, API inputs, secrets in code, dependencies and prompt injection. Prove each finding, rank it, fix it, retest.

## Third-party skills
Read them first. Look for hidden instructions, commands, network calls and requests for keys. Install nothing that cannot be read.

## Before finishing
- Say which tools were actually used and which were not available.
- Tool names come from public posts and were not tested here. Check licence, price and safety first.
