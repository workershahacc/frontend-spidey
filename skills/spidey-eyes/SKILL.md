---
name: spidey-eyes
description: Front-end design review only. Runs the same checks and screenshot review as frontend-spidey on a website or web app you own, lists every problem on every page at phone and laptop size worst first, proposes one consistent brand, and changes nothing until the user says which changes to make. Use for "spidey-eyes", "review my UI", "just tell me what looks wrong", "design audit without changing anything".
argument-hint: "[https://your-site or http://localhost:3000 ...]"
---

# spidey-eyes

Targets from the user: $ARGUMENTS

This is the review-only form of frontend-spidey. It finds and explains; it does not fix until the user answers.

## Until the user answers, change nothing

- Do not edit, create or delete files in the project. The only files written are the report and screenshots the script puts in `.frontend-spidey/`, which carries its own `.gitignore` so git never picks it up.
- Do not install anything, start a dev server, run the project's scripts, commit, push or deploy without asking.

## 1. Run the review

Read `${CLAUDE_SKILL_DIR}/../frontend-spidey/SKILL.md` and follow its **Rules and steps 1 to 6**: find the address, run the checks, look at every screenshot, propose the brand, trace each finding to the code, and report. Its script and guides are in `${CLAUDE_SKILL_DIR}/../frontend-spidey/`. Skip its step 7 (Fix).

## 2. Propose the changes

After the report, list the changes that would fix each problem, numbered, worst first:

- **What** changes, in plain words, and in which file (prefer the shared component or the theme over one page).
- **Why**: the problems it fixes, by their place in the report, and on which pages and screen sizes.
- **How it would be confirmed**: the pages and sizes to run again with `--only`, and what the new screenshot should show.
- The brand proposal as its own item, since it touches many files.

## 3. Ask

End with one question: which changes to make (all of them, some by number, or none).

- **None:** stop. Nothing was changed.
- **All or some:** make only those, following `${CLAUDE_SKILL_DIR}/../frontend-spidey/references/fixing.md`. Committing, pushing and deploying stay with the user.
