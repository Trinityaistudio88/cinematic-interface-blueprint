# Private engine

Jarvis is the face; the owner's own copy of the Trinity engine, with its own database, is the brain. The owner chose this on 2027-01-02. Customers stay on a different engine.

## Path of a message

Browser → `services.intelligence` → `/api/omni/v1/engine/*` (`src/lib/server/engine.ts`) → the engine's `/v1`.

- The owner session is checked against the database before the engine hears anything. With sign-in or the engine not set up, every call says so.
- The browser never sees the engine's address or token. The engine never sees the owner's session.
- The engine limits that token to status, the model list, and one account's conversations.
- Requests: `GET /status`, `GET /conversations`, `GET /conversations?id=`, `POST /conversations` `{conversationId, requestId, prompt}`, `DELETE /conversations` `{id}`. Shapes: `src/lib/contracts/engine.ts`.
- A message is sent once. If no answer arrives the screen says it may have been processed, and nothing is resent.
- An engine problem never signs the owner out.

## Not connected yet

Choosing a model, files, skills, tools and agents in chat (the screen names them and sends nothing), Jarvis memory as chat context, missions, voice. Pins and archive last for the visit only.

## Going live

1. Install the private copy on the server (`TRINITY_PRIVATE=1`, see the engine repository) and give it an AI model.
2. Put `OMNI_ENGINE_URL` and `OMNI_ENGINE_TOKEN` in Lovable Secrets.
3. Finish G1 (migration 0001 is applied): owner account, `OMNI_OWNER_ACCESS_ENABLED=1`, then `OMNI_OWNER_ENROLMENT_ENABLED=1` for the first authenticator and back to `0`.
4. Send one message, reload, open it again, delete it.
