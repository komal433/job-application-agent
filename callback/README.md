# Callback

Callback helps you get a job interview and get through it. You give it your resume and a job post.

1. **Match:** your resume is highlighted the way a recruiter reads it: what fits, what is weak, what is missing.
   You also get an **ATS score**: an estimate of how screening software would read it, with the job words you are missing.
2. **Rewrite:** each line is reworded for the job. You accept, edit or reject every change, then save a PDF.
3. **Interview:** you answer five questions aimed at your weak spots. After each answer you see what the interviewer is *thinking but not saying*. Then you rewind and try again.

Interviews work in English, Hindi and Hinglish, typed or spoken.

## What makes it different

**You can read the interviewer's mind.** Most practice tools only give a score. This one shows the private reaction to your exact words.

**It checks the AI's work.** Ordinary code, not AI, compares every claim with your real resume. If the AI adds a skill or number you never mentioned, that line is flagged and left out until you decide.

## Run it

Needs Node.js 20.9 or newer.

```
npm install
npm run dev
```

Open http://localhost:3000 for the landing page, or http://localhost:3000/app for the workspace. **Try the sample** works with no key.

To use your own resume, copy `.env.example` to `.env.local`, add a [Gemini key](https://aistudio.google.com/apikey) after `GEMINI_API_KEY=`, save, and restart.

## The AI pipeline (LangChain + LangGraph)

Every AI request runs through one LangGraph graph. LangChain handles the prompt template, the Gemini model and the JSON parsing. Only one node per request calls Gemini; the rest is ordinary code.

```mermaid
%%{init: {'flowchart': {'curve': 'linear'}}}%%
graph TD;
	__start__([<p>__start__</p>]):::first
	guard(guard)
	compare(compare)
	rewrite(rewrite)
	react(react)
	shape(shape)
	check_claims(check_claims)
	score_ats(score_ats)
	check_facts(check_facts)
	check_example(check_example)
	__end__([<p>__end__</p>]):::last
	__start__ --> guard;
	check_claims --> score_ats;
	check_example --> __end__;
	check_facts --> __end__;
	compare --> shape;
	react --> shape;
	rewrite --> shape;
	score_ats --> __end__;
	guard -. &nbsp;match&nbsp; .-> compare;
	guard -.-> rewrite;
	guard -. &nbsp;answer&nbsp; .-> react;
	shape -. &nbsp;match&nbsp; .-> check_claims;
	shape -. &nbsp;rewrite&nbsp; .-> check_facts;
	shape -. &nbsp;answer&nbsp; .-> check_example;
	classDef default fill:#f2f0ff,line-height:1.2;
	classDef first fill-opacity:0;
	classDef last fill:#bfb6fc;
```

| Node | What it does | Uses AI |
|---|---|---|
| `guard` | Refuses bad input before it can cost anything | No |
| `compare`, `rewrite`, `react` | LangChain chain: prompt template, Gemini, strict JSON | Yes, one call |
| `shape` | Forces the reply into the shape the screens expect | No |
| `check_claims` | Marks down any claim the resume does not back up, and scores the match | No |
| `score_ats` | Works out the ATS score | No |
| `check_facts` | Removes borrowed details from date lines and lists dropped resume lines | No |
| `check_example` | Flags made-up numbers in the suggested answer | No |

## Test it

```
npm test               # 41 code checks
npm run test:browser   # 18 checks in real Chrome, saves screenshots
npm run test:live      # 3 real Gemini calls, needs your key
```

The first two use fake AI replies, so they cost nothing. Results are in `submission/TESTS.md`.

## Cost

It uses `gemini-3.1-flash-lite`, which has a free tier. A full run is about 7 AI calls. LangChain's automatic retries are switched off, and the app stops at 100 calls a day (`DAILY_CALL_CAP`).

## Privacy

The Gemini key stays on the server. Work is saved only in the visitor's browser. Resume text, job posts and answers go to Google Gemini, which may use free-tier data to improve its products.

## Where things are

| Where | What it does |
|---|---|
| `app/page.js` | Landing page |
| `app/app/page.js` | Workspace: sidebar, state and views |
| `components/` | One file per view: Overview, Add, Match, Rewrite, Interview |
| `app/api/` | Reads resume files and runs the pipeline |
| `lib/pipeline.js` | The LangGraph graph |
| `lib/gemini.js`, `lib/prompts.js` | LangChain model and prompt templates |
| `lib/check.js`, `lib/ats.js` | Checks the AI's claims and works out scores |
| `lib/usage.js` | Daily call limit |
| `test/` | All tests |

## Known limits

- The ATS score is our own estimate. Real screening systems each score differently.
- Scanned resumes have no readable text, so they must be pasted in.
- The checks catch new numbers, missing job skills, dropped words such as "helped" or "basic", and claims of managing or leading. They can't catch every exaggeration, so read each line before sending.
- There are no user accounts. Each browser keeps its own work.
- The daily limit is counted in a local file, so it needs a shared store if hosted on several servers.

Built with Next.js, React, LangChain, LangGraph and Google Gemini, using Claude Code.
