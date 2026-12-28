/** Bounded, read-only ZIP inspection. Executable contents are never run. */
export interface ArchiveInspection {
  files: string[];
  skillPath: string | null;
  skillText: string | null;
  scripts: string[];
  hasPluginManifest: boolean;
}
const MAX_BYTES = 25 * 1024 * 1024;
const MAX_SKILL_BYTES = 512 * 1024;
const MAX_ENTRIES = 1000;
const SCRIPT = /\.(sh|bash|zsh|py|js|mjs|cjs|ts|rb|pl|ps1|bat|cmd|exe|bin)$/i;
export function isScriptPath(path: string): boolean {
  return SCRIPT.test(path) || /(^|\/)scripts\//i.test(path);
}
/** Conservative central-directory preflight; rejects ZIP64, encrypted and multi-disk data. */
export function preflightZip(buffer: ArrayBuffer): void {
  const v = new DataView(buffer);
  const end = v.byteLength;
  const fail = () => {
    throw new Error("ZIP structure or resource limits are unsupported.");
  };
  if (end < 22 || end > MAX_BYTES) return fail();
  let eocd = end - 22;
  while (eocd >= Math.max(0, end - 65557) && v.getUint32(eocd, true) !== 0x06054b50) eocd--;
  if (eocd < Math.max(0, end - 65557)) return fail();
  if (
    eocd + 22 + v.getUint16(eocd + 20, true) !== end ||
    v.getUint16(eocd + 4, true) ||
    v.getUint16(eocd + 6, true)
  )
    return fail();
  const count = v.getUint16(eocd + 10, true);
  if (count > MAX_ENTRIES || count !== v.getUint16(eocd + 8, true)) return fail();
  let pos = v.getUint32(eocd + 16, true);
  const limit = pos + v.getUint32(eocd + 12, true);
  if (limit !== eocd) return fail();
  let total = 0;
  const decoder = new TextDecoder();
  const paths = new Set<string>();
  for (let i = 0; i < count; i++) {
    if (pos + 46 > limit || v.getUint32(pos, true) !== 0x02014b50) return fail();
    const uncompressed = v.getUint32(pos + 24, true);
    const nameLength = v.getUint16(pos + 28, true);
    const next = pos + 46 + nameLength + v.getUint16(pos + 30, true) + v.getUint16(pos + 32, true);
    if (next > limit || v.getUint16(pos + 8, true) & 1 || v.getUint16(pos + 34, true))
      return fail();
    const path = decoder.decode(new Uint8Array(buffer, pos + 46, nameLength));
    if (
      !path ||
      path.startsWith("/") ||
      /^[A-Za-z]:/.test(path) ||
      path.includes("\\") ||
      path.split("/").includes("..") ||
      paths.has(path)
    )
      return fail();
    paths.add(path);
    if (((v.getUint32(pos + 38, true) >>> 16) & 0xf000) === 0xa000) return fail();
    total += uncompressed;
    if (total > MAX_BYTES || (/(^|\/)SKILL\.md$/i.test(path) && uncompressed > MAX_SKILL_BYTES))
      return fail();
    pos = next;
  }
  if (pos !== limit) return fail();
}
export async function inspectSkillArchive(file: Blob): Promise<ArchiveInspection> {
  if (file.size > MAX_BYTES)
    throw new Error("This package is larger than 25 MB and was not opened.");
  const data = await file.arrayBuffer();
  preflightZip(data);
  const { default: JSZip } = await import("jszip");
  const zip = await JSZip.loadAsync(data);
  const files = Object.values(zip.files)
    .filter((entry) => !entry.dir && !entry.name.startsWith("__MACOSX/"))
    .map((entry) => entry.name)
    .sort();
  const skillPath =
    files
      .filter((name) => /(^|\/)SKILL\.md$/i.test(name))
      .sort((a, b) => a.split("/").length - b.split("/").length)[0] ?? null;
  // Only the chosen SKILL.md is expanded, with a streaming output cap even
  // if a malicious ZIP lies about its declared decompressed size.
  const entry = skillPath ? zip.file(skillPath) : null;
  let skillText: string | null = null;
  if (entry) {
    skillText = await new Promise<string>((resolve, reject) => {
      // JSZip 3 has internalStream at runtime, but its shipped types omit it.
      type ByteStream = {
        on(event: "data", handler: (bytes: Uint8Array) => void): ByteStream;
        on(event: "error", handler: (error: Error) => void): ByteStream;
        on(event: "end", handler: () => void): ByteStream;
        pause(): ByteStream;
        resume(): ByteStream;
      };
      const stream = (
        entry as unknown as { internalStream(type: "uint8array"): ByteStream }
      ).internalStream("uint8array");
      const decoder = new TextDecoder();
      let bytes = 0;
      let result = "";
      stream
        .on("data", (chunk: Uint8Array) => {
          bytes += chunk.byteLength;
          if (bytes > MAX_SKILL_BYTES) {
            stream.pause();
            reject(new Error("SKILL.md exceeds 512 KB."));
            return;
          }
          result += decoder.decode(chunk, { stream: true });
        })
        .on("error", reject)
        .on("end", () => resolve(result + decoder.decode()))
        .resume();
    });
  }
  return {
    files,
    skillPath,
    skillText,
    scripts: files.filter(isScriptPath),
    hasPluginManifest: files.some((name) => /(^|\/)\.claude-plugin\/plugin\.json$/.test(name)),
  };
}
