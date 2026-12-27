# Connector protocol specification

- Record: `Connection` (`src/lib/contracts/index.ts`). Templates and the fields each protocol asks for: `src/lib/registry/connectors.ts`.
- Flow (Prompt 03): pick a service, one-step form (optional settings under "More options"), saved as a draft, detail panel opens with 1 Key, 2 Verify.
- Keys: never typed into the interface. `credentialRef` holds a vault reference only. See `AUTHORIZATION_POLICY.md`.
- Status: `connectionStatus()`; only a real successful verification gives Verified live.
- Capability evidence, weakest to strongest: provider claims (template), requested (owner), detected (discovery), tested, verified. `capabilityTier()` in `src/lib/registry/gateway.ts`.
- Verification checks per protocol: `checksFor()`. AI providers: reach, key, models, streaming, tool calling, structured output, vision. MCP: reach, key, tools, resources.
- Gateway: `routeCandidates()` returns verified, unpaused AI connections in the owner's order. Automatic top-ups are fixed off (prepaid only).
- MCP: remote (streamable HTTP) works from the cloud; local stdio needs the desktop companion and its command is stored as text and never run.
- Claude configuration import: values of environment variables are dropped at parse time; secret-looking arguments are masked.
- Templates with a fixed address: RelayModels, OpenRouter, Gemini, ElevenLabs, HeyGen, Replicate, GitHub, Vercel, Render, Contabo, Stripe. Others ask the owner for the address rather than guess it.
