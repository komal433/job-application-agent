// A made-up candidate, so people can look around without spending an AI call.
export const SAMPLE = {
  resume: `Asha Rao
asha.rao@example.com | Pune

SUMMARY
Commerce graduate who enjoys working with numbers.

EXPERIENCE
Accounts Assistant, Meadow Foods
June 2024 to present
• Was responsible for checking vendor invoices every week
• Made monthly expense reports in Excel using pivot tables
• Helped the team find duplicate payments worth Rs 1,40,000

Sales Intern, Corner Books
Jan 2024 to May 2024
• Talked to customers and noted their feedback
• Updated the stock sheet daily

PROJECT
Cafe Sales Study
• Studied 6 months of sales data of a local cafe and made charts in Excel

EDUCATION
B.Com, Pune, 2023

SKILLS
Excel, Tally, basic SQL`,
  job: `Junior Data Analyst, Northlane Retail

We need a junior analyst for our finance team. You will clean sales data, build weekly dashboards and explain what the numbers mean to store managers.

You have: strong Excel, working SQL, experience with Power BI or a similar tool, and the ability to explain findings to people who are not technical. Retail or finance experience is a plus.`,
  match: {
    role: 'Junior Data Analyst', company: 'Northlane Retail',
    verdict: 'You are worth a call: you have worked with real finance data and found real money. The gap is Power BI, and your SQL looks thin.',
    requirements: [
      { need: 'Strong Excel', keyword: 'Excel', must: true, status: 'have', quote: 'monthly expense reports in Excel using pivot tables', tip: 'Say who used the reports and what they decided.' },
      { need: 'Working SQL', keyword: 'SQL', must: true, status: 'partial', quote: 'basic SQL', tip: 'Name one query you wrote and the question it answered.' },
      { need: 'Power BI or a similar dashboard tool', keyword: 'Power BI', must: true, status: 'missing', quote: '', tip: 'Rebuild your cafe project in Power BI. The free version is enough.' },
      { need: 'Cleaning messy data', keyword: 'sales data', must: true, status: 'have', quote: 'find duplicate payments worth Rs 1,40,000', tip: 'Move this to the top. It is your best line.' },
      { need: 'Explaining numbers to non-technical people', keyword: 'findings', must: true, status: 'partial', quote: 'Talked to customers and noted their feedback', tip: 'Tell a story where you explained a number and someone acted on it.' },
      { need: 'Retail or finance experience', keyword: 'retail', must: false, status: 'have', quote: 'Accounts Assistant, Meadow Foods', tip: 'You have both. Say so in your first line.' },
    ],
    questions: [
      { q: 'You have not listed Power BI. How would you build our weekly dashboard?', why: 'Whether you learn tools or wait to be taught.' },
      { q: 'Tell me how you found those duplicate payments.', why: 'Whether you did it or just stood nearby.' },
      { q: 'What is the hardest SQL query you have written?', why: 'How basic your basic SQL is.' },
      { q: 'Explain your cafe study to me as if I run the cafe.', why: 'Whether you can talk without jargon.' },
      { q: 'A store manager says your numbers are wrong. What do you do?', why: 'Whether you stay calm and check.' },
    ],
  },
  rewrite: {
    name: 'Asha Rao', contact: 'asha.rao@example.com | Pune',
    headline: 'Accounts assistant moving into data analysis',
    summary: 'Commerce graduate with hands-on finance and retail data experience in Excel, Tally and basic SQL.',
    sections: [
      { title: 'Experience', items: [
        { heading: 'Accounts Assistant, Meadow Foods', meta: 'June 2024 to present', bullets: [
          { before: 'Helped the team find duplicate payments worth Rs 1,40,000', after: 'Helped uncover Rs 1,40,000 in duplicate payments by checking vendor records', why: 'Leads with the money.' },
          { before: 'Made monthly expense reports in Excel using pivot tables', after: 'Built monthly expense reports in Excel with pivot tables and Power BI', why: 'Matches the job post.' },
          { before: 'Was responsible for checking vendor invoices every week', after: 'Checked vendor invoices every week', why: 'Shorter, starts with a verb.' },
        ] },
        { heading: 'Sales Intern, Corner Books', meta: 'Jan 2024 to May 2024', bullets: [
          { before: 'Updated the stock sheet daily', after: 'Updated stock data daily', why: 'Uses the word data.' },
          { before: 'Talked to customers and noted their feedback', after: 'Collected customer feedback in person', why: 'Clearer action.' },
        ] },
      ] },
      { title: 'Project', items: [{ heading: 'Cafe Sales Study', meta: '', bullets: [
        { before: 'Studied 6 months of sales data of a local cafe and made charts in Excel', after: 'Analysed 6 months of cafe sales data and charted the trends in Excel', why: 'Sounds like the job.' },
      ] }] },
      { title: 'Education', items: [{ heading: 'B.Com, Pune', meta: '2023', bullets: [] }] },
      { title: 'Skills', items: [{ heading: '', meta: '', bullets: [{ before: 'Excel, Tally, basic SQL', after: 'Excel, Tally, basic SQL', why: '' }] }] },
    ],
  },
  takes: {
    0: [
      { answer: 'I have not used Power BI but I am a fast learner and I am sure I can pick it up quickly.', result: {
        thought: '"Fast learner." Everyone says that. If they wanted this job, why not open Power BI last night? It is free.',
        score: 2, worked: 'You were honest about the gap.', fix: 'Swap "fast learner" for proof that you have already started.',
        example: 'I have not used Power BI at work. In my current job I build the monthly expense report in Excel with pivot tables. For your dashboard, I would first ask store managers which [three numbers] they check on Mondays, sketch that in Excel, then rebuild it in Power BI.' } },
      { answer: 'Not at work yet. I build our monthly report in Excel. I would ask the store managers what they check on Monday, sketch it in Excel, then move it to Power BI. I started the free course on Sunday.', result: {
        thought: 'They asked what managers need before touching the tool. And they started on their own. I can work with this.',
        score: 4, worked: 'You began with what the managers need.', fix: 'Finish with one thing you have built so far, even if it is small.',
        example: 'Not at work yet, but I have started. I build our monthly report in Excel today. For your dashboard, I would ask managers what they check on Monday, sketch it in Excel, then move it to Power BI. So far I have rebuilt [one chart] from my cafe project.' } },
    ],
  },
};
