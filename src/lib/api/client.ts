/**
 * Single API client abstraction. Every backend call in the interface goes through `services`.
 *
 * PENDING BACKEND: no service below is implemented. Each returns a typed "not available"
 * result naming what it needs. It never simulates success. When a backend exists, replace
 * the implementation here (for example with server functions) without touching screens.
 */
import type { Capability, CheckResult, Connection, Message, ModelEntry } from "@/lib/contracts";
import type { RequirementId } from "@/lib/registry/requirements";

export type ServiceResult<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      reason: "backend-required" | "not-configured" | "permission-denied" | "failed";
      message: string;
      requires: RequirementId[];
    };

function pending<T>(message: string, requires: RequirementId[]): Promise<ServiceResult<T>> {
  return Promise.resolve({ ok: false, reason: "backend-required", message, requires });
}

export interface OmniServices {
  intelligence: {
    send(input: { conversationId: string; message: Message; modelId: string | null }): Promise<
      ServiceResult<Message>
    >;
  };
  connections: {
    test(connection: Connection): Promise<ServiceResult<{ latencyMs: number }>>;
    discoverModels(connection: Connection | null): Promise<ServiceResult<ModelEntry[]>>;
    verifyCapabilities(modelId: string): Promise<ServiceResult<Capability[]>>;
    storeCredential(connectionId: string): Promise<ServiceResult<{ credentialRef: string }>>;
    rotateCredential(connectionId: string): Promise<ServiceResult<{ credentialRef: string }>>;
    revokeCredential(connectionId: string): Promise<ServiceResult<{ revokedAt: string }>>;
    startOAuth(connection: Connection): Promise<ServiceResult<{ authorizeUrl: string }>>;
    runCheck(connection: Connection, checkId: string): Promise<ServiceResult<CheckResult>>;
    discoverTools(connection: Connection): Promise<ServiceResult<{ tools: string[]; resources: string[] }>>;
  };
  gateway: {
    route(input: { modelId: string | null }): Promise<ServiceResult<{ connectionId: string; modelId: string }>>;
  };
  packages: {
    inspectArchive(fileName: string): Promise<ServiceResult<{ files: string[] }>>;
    importFromGitHub(url: string): Promise<ServiceResult<{ files: string[] }>>;
    activate(id: string): Promise<ServiceResult<{ activatedAt: string }>>;
  };
  missions: {
    start(missionId: string): Promise<ServiceResult<{ runId: string }>>;
  };
  media: {
    generate(input: { medium: string; prompt: string }): Promise<ServiceResult<{ assetId: string }>>;
  };
  sessions: {
    pair(kind: "browser" | "computer" | "phone"): Promise<ServiceResult<{ sessionId: string }>>;
  };
  voice: {
    startConversation(): Promise<ServiceResult<{ sessionId: string }>>;
  };
}

export const services: OmniServices = {
  intelligence: {
    send: ({ modelId }) =>
      modelId
        ? pending("The model gateway that sends messages to your provider is not built yet.", [
            "model-gateway",
          ])
        : pending("No AI model is connected yet, so nothing was sent.", [
            "model-provider",
            "model-gateway",
          ]),
  },
  connections: {
    test: () =>
      pending("Connections are tested from the server. That service is not built yet.", [
        "connection-gateway",
      ]),
    discoverModels: () =>
      pending("Model discovery runs on the server and is not built yet.", ["connection-gateway"]),
    verifyCapabilities: () =>
      pending("Capability verification runs on the server and is not built yet.", [
        "connection-gateway",
      ]),
    storeCredential: () =>
      pending("Keys can only be saved once the encrypted credential vault exists.", [
        "credential-vault",
        "sign-in",
      ]),
    rotateCredential: () =>
      pending("Keys are replaced inside the encrypted vault, which does not exist yet.", [
        "credential-vault",
        "sign-in",
      ]),
    revokeCredential: () =>
      pending("There is no stored key to revoke: the encrypted vault does not exist yet.", [
        "credential-vault",
        "sign-in",
      ]),
    startOAuth: () =>
      pending("Provider sign-in is completed on the server, which is not built yet.", [
        "connection-gateway",
        "credential-vault",
      ]),
    runCheck: (connection) =>
      pending(
        connection.protocol === "mcp-stdio" || connection.protocol === "companion"
          ? "This runs on your own computer and needs the desktop companion."
          : "Checks are made from the server so your key never reaches the browser. That service is not built yet.",
        connection.protocol === "mcp-stdio" || connection.protocol === "companion"
          ? ["desktop-companion"]
          : ["connection-gateway", "credential-vault"],
      ),
    discoverTools: () =>
      pending("Tool discovery runs on the server and is not built yet.", ["connection-gateway"]),
  },
  gateway: {
    route: () =>
      pending("The gateway that picks a provider and sends the request is not built yet.", [
        "model-gateway",
        "model-provider",
      ]),
  },
  packages: {
    inspectArchive: () =>
      pending("ZIP packages are unpacked and inspected in a server sandbox, not built yet.", [
        "package-inspector",
      ]),
    importFromGitHub: () =>
      pending("Importing from GitHub needs a GitHub connection and the package inspector.", [
        "github",
        "package-inspector",
      ]),
    activate: () =>
      pending("Skills and plugins become active once an agent runtime can load them.", [
        "agent-runtime",
      ]),
  },
  missions: {
    start: () =>
      pending("Missions run on execution workers, which are not connected yet.", [
        "execution-worker",
        "model-provider",
      ]),
  },
  media: {
    generate: () =>
      pending("No media provider is connected, so nothing was generated.", ["media-provider"]),
  },
  sessions: {
    pair: (kind) =>
      pending(
        kind === "browser"
          ? "Browser control needs a cloud browser or the desktop companion."
          : kind === "computer"
            ? "Computer control needs the desktop companion app, which does not exist yet."
            : "Phone control needs the mobile companion app, which does not exist yet.",
        [kind === "browser" ? "cloud-browser" : kind === "computer" ? "desktop-companion" : "mobile-companion"],
      ),
  },
  voice: {
    startConversation: () =>
      pending("Live voice conversation needs a speech-capable model provider.", [
        "model-provider",
        "model-gateway",
      ]),
  },
};
