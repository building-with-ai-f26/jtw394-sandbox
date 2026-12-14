# Sponsor Memo: Done In 60 Seconds

**To:** My sponsor · **From:** Joseph Williams · **Date:** December 14, 2026
**Product:** [Done In 60 Seconds](https://done-in-60-seconds.onrender.com/) · [Product Page](https://building-with-ai-f26.github.io/jtw394-sandbox/)

## My call: Kill

I'm stopping work on Done In 60 Seconds. I didn't build it to start a business. I built it to learn how to use AI coding agents to develop, test, refine and ship a real product. That goal is done, and the product isn't strong enough to justify more work.

## Why

**1. The experiment worked.** Over six weeks I worked with a coding agent the whole way. I wrote a plan, shipped a live app on Render, ran a security audit and fixed what it found, added rate limits and a daily spend cap, built a 10-case eval suite and used it to improve the prompt, tested a rollback, and ran an unassisted user test. What I came for was learning how to direct, check and correct an agent, and I got it.

**2. A chatbot already does this job.** The whole product is "turn my resume into a 60-second STAR answer." Anyone can paste a resume and a question into ChatGPT or Claude, ask for a 150-word STAR answer, and get roughly the same result for free. My extras are a word budget set by speaking pace, a check that the answer stays grounded in the resume, and a list of gaps. They're nice, but they're not enough to make someone open a separate site instead of the chat window they already have open.

**3. The evidence doesn't argue against this.** The model was never the problem. After the prompt change, the evals scored 10/10 on grounding, 10/10 on shape and 4/4 on honesty. Each answer costs about $0.0004. But real usage is small: 3 people generated answers on the live site and 2 copied them. That's not enough to show demand that a chatbot doesn't already meet. One weakness is still unfixed: answers come out short at fast speaking paces (7/10 met the length rule). I could fix it, but fixing it wouldn't change the main problem.

**4. I'm satisfied stopping here.** There's room to grow: a live speaking speed tester, common answer banks, saved resumes in a database, or even turning the product into an in-browser widget. None of that changes the fact that a general chatbot is the real competitor. I'd rather put what I learned into a different project than keep polishing this one.

## What it cost

About $40 in build spend across the sprint (agent and API), plus a few cents of live API calls under an $8/month Anthropic spend limit. Hosting was Render's free plan.

## Shutting it down

- **Code:** stays on GitHub as a record, including the evals, the security audit and the build logs.
- **Live app:** I'll suspend the Render service and remove the API key, so nothing can keep spending money.
- **What I'm keeping:** the way of working. That means an `AGENTS.md` with "ask me first" rules, small PRs, tests before merging, evals before prompt changes, and a rollback plan before launch. I'll bring all of it to my next build.
