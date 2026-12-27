# Authorization policy

- No sign-in exists yet. Until it does, no real data or key may be stored.
- Keys: entered only on a future secure server form, encrypted in the vault, used server-side by the gateway, replaceable and revocable. The interface holds references only (Credentials screen, CTL-008).
- Permission policies per action type (ask, allow, block): Control > Permission policies. Approvals: Command > Approvals & safety.
- Always needs approval: payments, external messages, publishing, destructive file or database changes, production deployments, credential or device permission changes, sharing, installing executable packages.
- No skill, plugin, agent or imported file can grant itself permissions. Packages with scripts are quarantined; scripts and imported commands are never run.
- Spending: prepaid only; automatic top-ups cannot be enabled in the interface.
