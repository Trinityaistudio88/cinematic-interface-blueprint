# Integration registry

No integration is configured or verified. All contracts below are **proposed and pending backend implementation**. No endpoint has been invented.

## Connection contract

`Connection` in `src/lib/contracts/index.ts`: id, name, templateId, protocol, baseUrl, authMethod, credentialRef (reference only, never a secret), requestedCapabilities, verifiedCapabilities, scopes, timeoutMs, retries, monthlyBudgetUsd, discoverModels, discoverTools, origin, verification.

Protocols: openai-compatible, anthropic-compatible, mcp-remote, mcp-stdio, rest, openapi, oauth, webhook, n8n, external-agent, custom-execution, companion.

## Templates (`src/lib/registry/connectors.ts`)

RelayModels (openai-compatible, `https://api.relaymodels.com/v1`), OpenAI-compatible, Anthropic-compatible, Media provider, Social channel, GitHub, Supabase, n8n, Webhook, Vercel, Render, Contabo, GHL, Stripe, MUSE, External AI agent, Remote MCP, Local MCP, OpenAPI, Custom REST, Custom execution, Cloud browser, Desktop companion, Mobile companion.

## Added in Prompt 03

Templates: OpenRouter, Gemini, Neokens, OmniRoute, Local Ollama, ElevenLabs, HeyGen, Replicate, Kling, Runway, Veo, Luma, fal.ai, Rendering worker. Services: gateway.route, connections.runCheck, discoverTools, startOAuth, rotateCredential, revokeCredential. Full list: `API_CONTRACTS.md`; rules: `CONNECTOR_PROTOCOL_SPEC.md`.

## Service contracts (`src/lib/api/client.ts`)

| Service | Method | Needs |
| --- | --- | --- |
| intelligence | send | model provider, model gateway |
| connections | test, discoverModels, verifyCapabilities | connection gateway |
| connections | storeCredential | credential vault, sign-in |
| packages | inspectArchive, importFromGitHub, activate | package inspector, GitHub, agent runtime |
| missions | start | execution workers, model provider |
| media | generate | media provider |
| sessions | pair | cloud browser, desktop companion, mobile companion |
| voice | startConversation | model provider, model gateway |

## Future backend handoff

TRIAPP intelligence services, OmniRoute, RelayModels, Supabase PostgreSQL and Auth, Contabo workers, MUSE, n8n, GitHub, MCP gateways, media providers, rendering workers, mission execution, encrypted credential storage. None is connected.
