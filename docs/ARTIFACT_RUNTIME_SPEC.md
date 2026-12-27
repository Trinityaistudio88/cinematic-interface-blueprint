# Artifact runtime

- Kinds today: markdown, code, HTML, text. Versions, restore, rename, duplicate, export (`src/features/screens/artifacts.tsx`).
- Security boundary: HTML previews render in a sandboxed frame without access to the application, its storage, cookies or network credentials. Generated code is never run in the application context.
- Pending: React and interactive artifacts in an isolated runtime, sharing, publishing, targeted revision by instruction, persistence.
