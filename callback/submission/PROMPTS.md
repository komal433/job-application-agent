# 10 prompts to rebuild Callback

This is a clean guide for rebuilding the app in any AI app builder, one prompt at a time. **It was written after the app was built and is not the chat history.** The real conversation is in `TRANSCRIPT.md`.

### 1. Start the app
> Build a SaaS-style web app called Callback with Next.js and React, for people applying for jobs. Make a landing page at / and a workspace at /app with a sidebar: Overview, Documents, Match & ATS, Resume rewrite, Mock interview. The last three stay locked until a resume and job post have been compared. Save progress in the browser so a refresh loses nothing.

### 2. Design
> Make it look like a real product: white sidebar and top bar, light grey page, white cards, dark navy text, one cobalt blue for actions. Use green, amber and pink only to mean "got it", "weak" and "missing", always with the word. Show scores as rings. The landing page needs a hero with a product preview, features, how it works and questions, with no invented customers or numbers. Use the Anek font, which covers English and Hindi. It must fit a 375px phone.

### 3. Add a resume
> On the Add step, let people upload a PDF, Word or text resume, or paste it, and paste a job post. Read files on the server without AI. Refuse files over 4 MB, wrong types and scans, with a clear message. Let them pick English, Hindi or Hinglish for the interview.

### 4. Build the AI pipeline
> Use LangChain and LangGraph with Google Gemini, model gemini-3.1-flash-lite, key in .env.local on the server only. One graph: check input, then one Gemini call (LangChain prompt template, model, strict JSON), then tidy the reply, then verify it with ordinary code. Use minimal thinking, cap reply length, set retries to zero, never switch to a pricier model, and stop at 100 calls a day. Add a fake mode that never contacts Gemini.

### 5. Match
> Compare the resume with the job post. Return 6 to 9 requirements, each marked have, partial or missing, with an exact quote from the resume as proof. Check each quote with ordinary code. If it isn't really in the resume, mark it down to weak. Work out a score out of 100 in code, with must-haves counting double. Show the resume with the quotes highlighted. Also show an ATS score worked out in code from the job words found and simple layout checks, and say it is an estimate.

### 6. Rewrite honestly
> Rewrite each resume line for the job, showing the old line under the new one. Let people swap, edit or leave out each line, then save as PDF or copy. Use code to flag any number or missing job skill the AI added, and leave those lines out by default. List anything the rewrite dropped.

### 7. Mind-reading interview
> Write five interview questions aimed at the candidate's weak spots. After each answer, show the interviewer's private thought about their exact words, a score out of 5, what worked, one change to make, and a stronger answer using only true facts. Add Rewind so they can try again and compare attempts. After all five, show a one-page cheat sheet.

### 8. Voice and a sample
> Let people speak answers and hear questions using the browser's free built-in voice. Add a made-up sample candidate so anyone can explore the whole app without a key.

### 9. Test it
> Write tests that cost nothing. Cover: quote checking (including Hindi), the score, invented facts, broken AI replies, the exact request sent to Gemini, no retries, the daily limit, PDF and Word reading, bad files, and the key never reaching the browser. Then use the whole app in real Chrome, on desktop and phone.

### 10. Package it
> Write a short README. Export the real conversation as a transcript. Make a zip of all the code, tests and screenshots, without the secret key or installed packages. Unzip it somewhere new and check that it installs and passes its tests.
