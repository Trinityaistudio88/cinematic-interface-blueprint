---
name: automations-and-agents
title: Automations and AI agents
description: Use when designing, building or fixing an automation, workflow or agent, for example in n8n or Make, or when someone describes a repetitive task.
needs: n8n or Make, and the accounts the flow touches.
version: 2.0.0
author: Trinity
license: Proprietary
---

# Automations and AI agents

## Goal
A flow that does the boring part reliably, stops safely when unsure, and can be understood later.

## Ask first
Trigger; how often; exact result; systems involved; what a mistake would cost; who approves.

## Choose the simplest thing
Fixed steps: a workflow. Judgement within one step: a workflow with one AI step. Open-ended work that chooses its own steps: an agent, with narrow tools. Do not use an agent where a rule works.

## One-page design
Trigger; inputs with an example; steps; decisions; output; failure handling; approval points; daily limit and cost limit; owner.

## Build
1. Start with sample data and no live sending.
2. Check each input; reject incomplete items with a reason.
3. Ask AI steps for a fixed set of fields and verify them.
4. Make reruns safe: record a unique ID so nothing is sent or charged twice.
5. Retry briefly on temporary errors, then alert a person.
6. Keep secrets in the platform's credential store.
7. Require approval before sending, posting, paying or deleting.

## Agent instructions template
Role. Goal. What you may use. What you must never do. When to stop and ask. Output format. Example of a good result.

## Test cases
Normal item; empty item; duplicate; very long text; text that tries to give the agent instructions; service down.

## Launch
Run small for a week, read the log daily, then widen. Write how to switch it off.

## Starter flows
Long video to short clips; form to CRM with a draft reply; weekly newsletter draft; one post adapted per channel.

## Templates from others
Read every node, credential and web address before use.

## Before finishing
- Run the quality checks above and say which passed, which failed and which could not be run.
- Say which tools were actually used and which were not available.
- Tool names come from public posts and were not tested here. Check licence, price and safety first.
