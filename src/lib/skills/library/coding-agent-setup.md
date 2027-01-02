---
name: coding-agent-setup
title: A better Claude Code setup
description: Use when improving a coding agent setup, writing CLAUDE.md, choosing plugins or skills, cutting token use, or when the agent keeps making the same mistakes.
needs: Claude Code or a similar coding agent.
version: 2.0.0
author: Trinity
license: Proprietary
---

# A better Claude Code setup

## Goal
An agent that knows the project, checks its own work and does not waste effort.

## Project memory
Keep CLAUDE.md short: what the project is, how to run and test it, rules that are not obvious, what never to touch, how to report. Delete lines that change nothing. Move long detail into documents it can open when needed.

## Working loop
1. State the result wanted and how it will be checked.
2. Explore before editing.
3. Plan larger work and agree it.
4. Small change, run tests, look at the screen for interface work.
5. Review the diff, ideally with a fresh reviewer.
6. Commit small.

## Task template
Goal: [outcome]. Context: [files, links]. Constraints: [rules]. Done when: [check that can be run]. Ask before: [risky actions].

## Saving tokens
New session for a new topic; summarise before context fills; point to files, do not paste them; cheaper models for routine work and a strong one for planning and review; remove unused plugins and connectors.

## Adding plugins
Name the problem first. Read and scan the plugin (see app-security). Add one, use it for a week, keep it only if it helped.

## Repeated mistakes
Find the missing fact or check, add a test or one clear rule, confirm the mistake stops.

## Tools
Superpowers, Agent Skills, Find Skills, Spec Kit, Context7, Playwright CLI, Chrome DevTools MCP, Graphify, Headroom, CodeBurn, Ponytail, official Claude plugins (including its /doctor style setup audit where your version has it).

## Before finishing
- Run the quality checks above and say which passed, which failed and which could not be run.
- Say which tools were actually used and which were not available.
- Tool names come from public posts and were not tested here. Check licence, price and safety first.
