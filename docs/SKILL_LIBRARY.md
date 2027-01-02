# Starter skill library

14 text-only skills in `src/lib/skills/library/`, shown under Control > Skills > Ready-made skills.
Written by Trinity from a study of public posts by @nick_saraev (547 captions collected 2027-01-02;
see `trinity-internal-style-studio/research/nick-saraev`). His text is not copied. Tool claims are untested.

Left out on purpose: removing AI safety limits, leaked system prompts, cloning others' products,
hidden meeting assistants and scraping against site terms.

## What Jarvis still needs to run them
| Order | Missing piece | Gives Jarvis | Roadmap |
|---|---|---|---|
| 1 | Owner account and login commissioned | Private, saved skills | G1 |
| 2 | Saved skill storage (skills now last one visit) | Add once, keep | after G1, schema change through Lovable |
| 3 | Model provider and credential vault | Answers | G2 |
| 4 | Connector gateway with MCP | Blender, Higgsfield, n8n, browser | G2 |
| 5 | Agent runtime that loads a skill when relevant | Skills actually run | G3 and extension runtime |
| 6 | Approval and spending limits | Safe posting, sending, paid generation | with 5 |

Outside accounts, by skill, are listed in each skill's `needs` line. Several are paid.

## Skill directory

`src/lib/skills/directory.ts` lists 62 third-party skills and tools named in the study, shown under Control > Skills. They are links only. They were matched to GitHub repositories by name on 2027-01-02, with licences as GitHub reported them; none is installed or tested.

Left out on purpose: app cloners, leaked system prompts, free-tier pooling proxies, safety-removal tools, scrapers and video rippers, and trading tools. Named by the creator but not matched to a repository: his Vox skill, Cinematic Skill, Craft Anything and Hairline.
