# TinkerHub Campus 26–27 · Applications Dashboard

Live dashboard pulling data from Airtable via Anthropic API + MCP.

## Deploy in 2 minutes

### 1. Push to GitHub
```bash
git init
git add .
git commit -m "TinkerHub dashboard"
gh repo create tinkerhub-dashboard --public --push
```
(or create the repo manually on github.com and push)

### 2. Deploy to Vercel
```bash
npx vercel --prod
```
When prompted, accept all defaults.

### 3. Add the API key in Vercel
Go to your project on vercel.com →
**Settings → Environment Variables** → Add:

| Name | Value |
|------|-------|
| `ANTHROPIC_API_KEY` | your key from console.anthropic.com |

Then **Redeploy** once (Settings → Deployments → Redeploy).

That's it — your dashboard is live! 🎉
