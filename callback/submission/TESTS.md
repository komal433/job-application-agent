# Test report

**10 December 2026. 59 of 59 checks passed: 41 code checks and 18 in real Chrome.** These use fake AI replies and cost nothing. The 18 browser checks also passed once against the development server (`npm run dev`).

## Test with real Gemini

7 real calls were made to `gemini-3.1-flash-lite` with the made-up sample resume.

| Calls | What was tried | Result |
|---|---|---|
| 3 | `npm run test:live`: match, rewrite and interview answer | All three replied correctly |
| 2 | Match with Hinglish questions, and rewrite, through the running website | Worked in 3 to 6 seconds, but the rewrite overstated the candidate |
| 2 | The same two after fixing the prompts | "Helped", "updated" and "basic" were kept in the bullets. The summary still dropped "basic", which the new code check flags |

The fixes for dates and repeated headings were made after the last real call and are covered by code checks only.

## 10 main tests

| # | What we try | What should happen | Result |
|---|---|---|---|
| 1 | Give a resume and a job post | Match score, ATS score and highlights appear | Passed |
| 2 | Upload a PDF, Word or text resume | The text is read correctly | Passed |
| 3 | Upload a wrong, broken, empty or huge file | A clear message, no crash | Passed |
| 4 | AI claims experience that isn't in the resume | The pipeline marks it down to weak | Passed |
| 5 | AI adds "Power BI" to a resume that never mentions it | The line is flagged and left out | Passed |
| 6 | Answer a question, rewind, answer again | A hidden thought each time, both tries kept | Passed |
| 7 | Finish all five questions | The cheat sheet appears | Passed |
| 8 | Gemini is busy or failing | A clear message, only one call, no retry | Passed |
| 9 | Go over the daily limit | The call is stopped before it reaches Gemini | Passed |
| 10 | Use every screen on a phone | Nothing runs off the side | Passed |

## Every check

### Code checks

```
ok 1 - home page loads
ok 2 - match, rewrite and answer all reply
ok 3 - bad requests are refused before any AI call
ok 4 - reads a PDF and keeps its lines
ok 5 - reads a Word file
ok 6 - wrong, broken, empty and huge files get a clear message
ok 7 - the key is never sent to the browser
ok 8 - ATS: finds the job words that are really there
ok 9 - ATS: adding a missing word raises the score
ok 10 - ATS: score stays between 0 and 100
ok 11 - finds quotes across spacing, case and punctuation
ok 12 - survives characters that change length when lowercased
ok 13 - finds Hindi text
ok 14 - marks down claims the resume does not support
ok 15 - score weights must-haves double
ok 16 - catches invented numbers and skills, allows real ones
ok 17 - highlight keeps every character, even with overlaps
ok 18 - broken AI replies never crash the screens
ok 19 - empty replies are refused
ok 20 - scores stay between 1 and 5
ok 21 - an unknown status becomes missing, never a match
ok 22 - the sample passes the same checks as real replies
ok 23 - lines dropped by a rewrite are reported
ok 24 - taking sole credit for helped work is caught
ok 25 - an update turned into managing is caught
ok 26 - basic SQL turned into strong SQL is caught
ok 27 - only basic knowledge never counts as a full match
ok 28 - copied bullet symbols and repeated degree lines are removed
ok 29 - ATS looks for the skill, not the word experience
ok 30 - a city borrowed from the contact line is removed
ok 31 - a heading that repeats the section title is removed
ok 32 - match: asks the cheap model once, with short replies
ok 33 - match: the graph verifies claims and scores in order
ok 34 - answer: made-up numbers in the suggested answer are flagged
ok 35 - a busy Gemini is called once only, never retried
ok 36 - a failing Gemini is called once only, never retried
ok 37 - a wrong key gives a clear message
ok 38 - a cut-off reply is refused, not half-used
ok 39 - rewrite: runs, and the daily limit then stops the next call
ok 40 - bad input and a missing key send nothing
ok 41 - the pipeline has the expected steps
# tests 41
# pass 41
# fail 0
```

### Browser checks

```
ok 1 - landing page opens and leads into the workspace
ok 2 - uploading a resume file fills the box
ok 3 - an AI error is shown clearly and the work is kept
ok 4 - analysis shows match score, ATS score and highlights
ok 5 - requirements can be filtered and located in the resume
ok 6 - overview shows scores, gaps and the pipeline steps
ok 7 - rewrite catches the invented skill and leaves it out
ok 8 - lines can be swapped, edited, left out and put back
ok 9 - copy text gives exactly the chosen resume
ok 10 - save as PDF contains only the resume
ok 11 - the question can be heard and the answer spoken
ok 12 - answers get a hidden thought, and rewinding adds a second try
ok 13 - work is still there after a refresh
ok 14 - finishing all 5 questions gives the cheat sheet
ok 15 - start over clears everything
ok 16 - the sample opens straight from the landing page link
ok 17 - every screen fits a phone
ok 18 - no errors in the browser
18 browser checks passed
```

## Found and fixed while testing

- Opening the sample from the landing page would have shown an empty workspace in development mode.
- A long resume could have been cut off during the rewrite, so the reply limit was raised.
- A build warning would have bundled the whole project into the server.
- The word "retail" was once wrongly flagged as invented.
- A missing tab icon caused a browser error.
- Real Gemini replies started bullets with a bullet symbol, which would have printed twice.
- Real Gemini replies turned "helped find" into "identified", "updated" into "managed" and "basic SQL" into "strong SQL skills".
- Real Gemini gave the candidate the job title they were applying for, added a city to job dates, and repeated the degree line and the Skills heading.
