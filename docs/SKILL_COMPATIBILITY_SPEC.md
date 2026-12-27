# Skill compatibility

- Format: SKILL.md with frontmatter (name, description, version, author, license, tools, dependencies). Parser: `parseSkillMarkdown`.
- Import paths that work now: paste, SKILL.md file, ZIP package (listed and read in the browser, `archive.ts`), public GitHub repository or folder (`github.ts`).
- Pending: private GitHub repositories, marketplaces, create-from-conversation, server-side security scan, resource file browser.
- Packages containing scripts are added in quarantine. Nothing is executed.
- Management built: enable, disable, edit, duplicate, export, roll back, remove, scope, automatic or manual activation. Running, testing and usage history need the agent runtime.
- Progressive disclosure (metadata first, body on demand) is a runtime requirement, not implemented.
