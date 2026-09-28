# T001: Repository reconnaissance and legacy freeze

**Assignee:** Claude Code
**Branch:** `task/T001-recon`
**Depends on:** nothing
**Read first:** `AGENTS.md`

## Goal

Give the tech lead an accurate picture of the codebase and the content, so that the spec schema and the pipeline fit how things actually work. Freeze the legacy content. **Change no app behaviour.**

## Do

1. **Stack.** Document the following:
   - languages, frameworks, package manager, build and deploy process, and hosting
   - where the chess logic runs (client, server or both)
   - every chess library in use, with its exact version
2. **Content location and format.** Find all course and level content. Write a table documenting every field in the level data, giving its type, its meaning and an example. Infer the meaning from the code that reads the field, and cite `file:line`. Cover at least the following:
   - the FEN and the side to move
   - the expected learner moves: their notation (SAN, UCI or something else) and whether several moves can be accepted
   - opponent responses and any branching
   - hints, explanations and feedback text
   - arrows, highlights and any other annotations
   - course ordering and other metadata
3. **Trace move handling from start to finish.** Document each of the following:
   - how a level loads its position
   - whether and where the position is validated
   - how the app decides a learner's move is correct
   - what happens on an unexpected move
   - how promotions are handled
   - how opponent replies are triggered

   Cite `file:line` throughout. Identify exactly why the interface allowed a king capture in the Short-Side Defence incident. **Do not fix it.**
4. **Existing validation.** List every existing validation script and test. For each one, give what it checks, how to run it, and whether it currently passes. Run them and record the results.
5. **Census.** List every course with its level count, and give the total.
6. **Freeze the legacy content.**
   - If the content lives in files, copy all course content into `content/legacy/`, preserving the directory structure. Then write `content/legacy/MANIFEST.sha256` with one checksum per file.
   - If the content lives in a database or a CMS, **stop and ask before touching it.** Propose a read-only export command in your report.
7. **Quick legality census.** This is a throwaway script, so keep it out of the real pipeline.
   - In a separate virtual environment, write `scratch/legality_census.py`.
   - Using python-chess `Board.status()`, check the starting FEN of every level.
   - Where the format makes it possible, also check every position reached by playing the level's scripted moves.
   - Output `reports/T001-legality-census.csv` with these columns: `course, level_id, position_index, fen, status_flags`.
   - In the report, give counts per status flag only. Don't interpret the chess.

## Do not

- Change any app code, content, tests or configuration.
- Fix bugs you find. Report them instead.
- Add dependencies to the app itself. Use a separate virtual environment for scratch work.
- Touch any production data store without asking first.

## Acceptance criteria

- `reports/T001-recon.md` exists, using the standard report format plus these sections: **Stack**, **Content format (field table)**, **Move handling trace**, **King-capture root cause**, **Existing validation**, **Census** and **Legality census summary**.
- `content/legacy/` and its manifest exist, or a documented export proposal takes their place.
- `reports/T001-legality-census.csv` exists.
- `git diff main` shows changes only under `content/legacy/`, `reports/` and `scratch/`.
