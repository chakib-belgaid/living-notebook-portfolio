---
name: write-article
description: Use when writing, revising, reviewing or formatting an article for chakibbelgaid.com/writing, or turning experiment notes or a project into a post in Chakib's style.
---

# Write an article in Chakib's style

An article is a **measured question**: what he wanted to know, what he did, what came out, how far it holds, and the question it leaves open. The voice is first person, plain and flat. The reader is an engineer who doesn't know the project.

## Steps

1. `npm run article -- new "Title"` makes a branch, a folder and a draft. Work in that folder. For pictures, turn `<slug>.md` into `<slug>/index.mdx`.
2. Read `world/writing/rattle-zlib-tokens/index.mdx` whole. It is the reference for voice and length.
3. List every claim you plan to make beside its source (log, notes, commit, link) and its scope. Done when each claim has both. A claim without a source leaves the article, and goes in your report to Chakib.
4. Write it in the shape below.
5. Reread each sentence that holds a number or a "because" against the list from step 3.
6. `npm run article -- check`. Done when it passes and names no figure of yours that scrolls sideways. Look at the page at 390 px and on a desktop, in light and dark.
7. Stop and hand it over with the preview address, what you left out, and what you could not verify. `npm run article -- publish` pushes to a public repository: Chakib runs it, or asks for it.

## Shape

| Part | What it is |
| --- | --- |
| Title | The question or subject, then what was examined: "Where the tokens go in verified code: Rattle's zlib, measured" |
| Description | The main result with its number, then what it means or costs. Two sentences. |
| First figure | The main result, before any heading. Its caption gives machine or commit, sample and unit. |
| TL;DR | Three or four bullets, each a finding with its scope. The last links the data and code, when they are public. |
| Context | What the thing is, for someone who never heard of it, and why the question matters. Ends on the question. |
| Method | Enough to repeat it: versions, commit, machine, baseline, repeats, and the rule for calling a result. |
| Results | Numbers first, then what they show. Further sections are named after what they look at. |
| What it means | The consequence. A proposal is called one: "This is a proposal: I have not checked that…" |
| Caveats | Bold label, then one or two sentences: what was not measured, untested rivals by name, mistakes made. |
| Sources | Links, and an invitation to run it on other hardware and share the data, when the harness is public. |
| Closing question | The last section, headed by a question. |

An article without an experiment keeps the shape and drops Method and Results for sections named after its subject.

**The closing question** is one the numbers raise and can't answer. Put the cost or gain on an everyday scale, with the arithmetic called arithmetic, say where it is clearly worth it and where it may not be, then end on the question in bold:

> Some code clearly earns that price: a decoder that reads untrusted input, for example. A lot of other code may not, and proving everything is only one end of the scale.
>
> So with a price this heavy, before even counting the generation of the proofs, **how much of a piece of software do we really need to prove?**

## Claims

Each pair is a real correction to a draft.

| Draft | Published | Why |
| --- | --- | --- |
| Verification's entire energy bill sits at build time | Checking the proofs is paid at build time. The energy spent writing the proofs is not measured. | Name what was measured, and what wasn't |
| Proofs do not slow the binary down | Proofs do not slow compression down: at level 6 […]. Decompression was inconclusive. | The claim stops where the evidence stops |
| Removing tmpfs write dilution widened the lead | The files changed too, so this is consistent with an overhead effect but does not isolate it. | Two things changed, so no cause |
| Regressed L9 by +2.5% | At L9 it measured 2.5% more energy, inconclusive under my rules | An interval across "no effect" is a result: inconclusive |
| After an edit | After a comment-only edit. A real code edit should cost more. | Say what the test really did |
| `Z/F = 1.938`, `E36b` | the ratio over zlib-rs without PGO, the non-Silesia run | Names a reader knows, not lab codes such as "corpus A" |

## Sentences

- Short, one idea each. The number sits in the sentence that needs it: "Proofs are 57.9% of the 926,545 characters".
- "I" for what he did and decided: "I counted", "I measured none of the three".
- Commas, colons and full stops do the work of dashes.
- Direction in words: "cuts active time by 16.0%", "draws 12.3% more power".
- Numbers in plain text. Backticks are for code, files and commands.
- A term is explained where it first appears, in half a sentence.
- American spelling: optimize, favor, liter.

## Figures and tables

- Each figure is an SVG file next to the article, imported and used as `<figure><Name /><figcaption>…</figcaption></figure>`.
- Draw for a phone first. The site forces an SVG to 600 px unless it says otherwise, so open it with `viewBox="0 0 400 H" style="min-width:0;max-width:600px"`, and stack panels one above the other. Text is 13 or larger, which leaves it readable at 390 px. `world/writing/rattle-zlib-energy/forest.svg` shows the structure.
- The first line inside is the finding, as a sentence; the second says what is plotted and the unit.
- Colors are the page's own, so dark mode works: `var(--ink)` text, `var(--soft)` notes, `var(--line)` grid, `var(--coral)` the subject, `var(--c0)` to `var(--c4)` the rest.
- `role="img"` and an `aria-label` with the finding and its numbers. An illustration says so in its caption: "Illustration of the trade-off, not measured."
- Tables hold plain numbers with their unit, and a sentence before them says how to read a column.
