# Bundled from Leonxlnx/taste-skill

This folder is an unmodified copy of [`skills/taste-skill`](https://github.com/Leonxlnx/taste-skill/tree/033b4aa/skills/taste-skill) from [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill), at commit `033b4aa`, by Leonxlnx and the Taste Skill contributors. It is used under the MIT licence, whose text is in [LICENSE](./LICENSE) beside this file; that licence, not frontend-spidey's, covers everything in this folder.

The folder is named `design-taste-frontend`, the skill's own name and the name its installer uses, so its Stop hook finds its scripts. Added here: this note and `LICENSE`, copied from the root of the upstream repository. Nothing else was changed.

This is the full kit: about 120 MB with its photo, icon and layout library, and a Claude Code Stop hook (declared in `SKILL.md`) that runs `scripts/gate.mjs` at the end of each Claude turn while the skill is in use. Upstream's [SECURITY.md](https://github.com/Leonxlnx/taste-skill/blob/033b4aa/SECURITY.md) explains that the hook only checks pages in a folder where the skill itself started a build.

To update, copy the folder again from the upstream repository and change the commit above.
