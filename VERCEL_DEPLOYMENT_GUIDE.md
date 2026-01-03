# Vercel Deployment Guide for QuiZen

This guide provides step-by-step instructions to deploy your QuiZen application to Vercel with all features working properly.

## Prerequisites

Before starting, ensure you have:

- A GitHub, GitLab, or Bitbucket account with your code repository
- A Vercel account (free tier works: https://vercel.com/signup)
- Supabase project with database schema already set up
- Groq API key (if using AI quiz generation)

## Phase 1: Prepare Your Repository

### Step 1: Commit and Push Your Code

Before deploying, ensure all your code is committed and pushed to your repository:

```bash
# Check git status
git status

# Add all changes
git add .

# Commit with a meaningful message
git commit -m "Add Vercel configuration for deployment"

# Push to your repository
git push origin main
```

**Important:** The `vercel.json` file and updated `server/node-build.ts` should be committed and pushed.

### Step 2: Verify Build Works Locally

Test the build process on your machine:

```bash
# Install dependencies
pnpm install

# Run the build
npm run build

# Verify dist folder is created with spa and server subdirectories
ls -la dist/
# You should see: spa/ and server/
```

If the build succeeds locally, it will succeed on Vercel.

## Phase 2: Connect to Vercel

### Step 3: Import Project to Vercel

1. Go to https://vercel.com
2. Click **"Add New..."** → **"Project"**
3. Select your Git provider (GitHub/GitLab/Bitbucket)
4. Find and import your repository
5. Click **"Import"**

### Step 4: Configure Build Settings

In Vercel's project import screen:

**Project Name:** Keep default or customize (e.g., `quizen-app`)

**Framework Preset:** Select **"Other"** (it will auto-detect from vercel.json)

**Build Command:** Should be automatically set to `npm run build` (from vercel.json)

**Output Directory:** Should be automatically set to `dist` (from vercel.json)

**Install Command:** Should be automatically set to `pnpm install` (from vercel.json)

These settings come from your `vercel.json` file, so they should be pre-filled correctly.

## Phase 3: Set Environment Variables

### Step 5: Add Environment Variables to Vercel

This is **CRITICAL** for your application to work. Without these, your app will not function.

In the Vercel project settings:

1. Click **"Settings"** tab
2. Go to **"Environment Variables"**
3. Add the following variables:

| Variable Name            | Value                                                   | Type   |
| ------------------------ | ------------------------------------------------------- | ------ |
| `VITE_SUPABASE_URL`      | Your Supabase project URL (from Supabase dashboard)     | String |
| `VITE_SUPABASE_ANON_KEY` | Your Supabase anon key (from Supabase → Settings → API) | String |
| `GROQ_API_URL`           | Your Groq API endpoint (if using AI generation)         | String |
| `NODE_ENV`               | `production`                                            | String |

**Finding Your Supabase Credentials:**

1. Go to your Supabase project: https://app.supabase.com
2. Click **Settings** → **API**
3. Copy the **Project URL** → paste in `VITE_SUPABASE_URL`
4. Copy the **Anon public** key → paste in `VITE_SUPABASE_ANON_KEY`

**Important:** These variables will be available in both:

- Client-side (when prefixed with `VITE_`)
- Server-side (all environment variables)

### Step 6: Select Environments

Make sure environment variables are applied to:

- ✅ Production
- ✅ Preview
- ✅ Development

Click on each environment and ensure all variables are set.

## Phase 4: Deploy

### Step 7: Deploy to Vercel

1. After setting all environment variables, click **"Deploy"** button
2. Wait for the build to complete (usually 2-5 minutes)
3. You'll see deployment status in real-time

**What happens during deployment:**

```
1. Vercel installs dependencies: pnpm install
2. Runs build command: npm run build
   - Builds Vite client: vite build → dist/spa/
   - Builds Express server: vite build --config vite.config.server.ts → dist/server/
3. Starts the application: node dist/server/node-build.mjs
4. Express server serves:
   - Static SPA from dist/spa/
   - API routes from /api/*
   - React Router fallback for all other routes
```

### Step 8: Verify Deployment

Once deployment completes:

1. Click the **URL** at the top of the deployment log to open your app
2. Test the following:

**✅ Check if deployment successful:**

```
- App loads without errors
- Console shows no 404 errors
- Check Network tab: all resources load
```

**✅ Test Authentication (Email):**

- Go to `/login`
- Click "Sign Up"
- Create a new account with email and password
- Verify signup works
- Login with those credentials
- Verify login works

**✅ Test API Routes:**

- Open browser DevTools → Console
- Run: `fetch('/api/ping').then(r => r.json()).then(console.log)`
- Should see: `{ message: "ping" }`

**✅ Test Database Integration (Supabase):**

- After login, verify the dashboard loads
- Check that your user profile is created in Supabase
- Go to Supabase → Tables → profiles
- Verify your user record exists

**✅ Test Quiz Features (if applicable):**

- Create a quiz (as teacher)
- Submit a quiz (as student)
- Check Supabase tables: quizzes, questions, attempts
- Verify data is saved correctly

**✅ Test AI Quiz Generation (if using Groq):**

- Try the "Generate Quiz with AI" feature
- Verify it calls the API endpoint
- Check Groq API usage in Groq dashboard

## Phase 5: Production Optimization

### Step 9: Enable Production Optimizations

After successful deployment, optimize your production setup:

**Enable Automatic Deployments:**

1. In Vercel dashboard, go to **Settings** → **Git**
2. Under "Deploy on push", ensure:
   - ✅ **Production** deployments on `main` branch
   - ✅ **Preview** deployments on pull requests

**Configure Domains (Optional):**

1. In Vercel dashboard, go to **Settings** → **Domains**
2. Add your custom domain (if you have one)
3. Follow Vercel's DNS configuration steps

**Monitor Performance:**

1. Go to **Analytics** tab in Vercel
2. Monitor:
   - Request times
   - Error rates
   - Cache hit ratio

## Phase 6: Troubleshooting

### Issue: Build Fails

**Error: "Cannot find module"**

- Solution: Run `pnpm install` locally to verify dependencies
- Check `package.json` - all dependencies listed?

**Error: "VITE_SUPABASE_URL is not defined"**

- Solution: Environment variables not set in Vercel
- Go to Settings → Environment Variables
- Verify `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set
- Redeploy

### Issue: App Loads But Features Don't Work

**Error: "Cannot connect to Supabase"**

1. Verify environment variables in Vercel Settings
2. Check Supabase project is active: https://app.supabase.com
3. Verify URL and key are correct (no extra spaces)
4. In browser console, check: `console.log(import.meta.env.VITE_SUPABASE_URL)`

**Error: "API routes 404"**

1. Check that Express server is running
2. In browser console, run: `fetch('/api/ping').then(r => r.json())`
3. Should return `{ message: "ping" }`
4. If not, redeploy

**Error: "Authentication not working"**

1. Go to Supabase → Authentication → Providers
2. Verify Email provider is enabled
3. Check that SMTP is configured (if sending emails)
4. Test signup/login in local dev: `npm run dev`

### Issue: Slow Performance

**Optimize:**

1. Check Vercel Analytics → response times
2. Check server logs: Vercel → Deployments → Function logs
3. Optimize database queries in Supabase
4. Enable CDN caching in Vercel Settings

### Issue: Environment Variables Not Available

**Solution:**

1. Make sure variables are set for **all three environments**: Production, Preview, Development
2. After changing env vars, **redeploy** (new deployment uses updated env vars)
3. Verify in Vercel Settings → Environment Variables

## Phase 7: Continuous Deployment

### Step 10: Set Up Auto Deployment

Once deployment is working:

**For automatic deployments on every push to main:**

1. Go to Vercel project Settings
2. **Git** → Deploy on push: Enabled
3. Every push to `main` automatically deploys

**For preview deployments on PRs:**

1. This is enabled by default
2. Every PR gets a preview URL for testing

**Rollback if needed:**

1. Go to Deployments tab
2. Click on previous deployment
3. Click "Promote to Production"

## Monitoring Checklist

After deployment, monitor these regularly:

- [ ] Check Vercel Analytics for error rates
- [ ] Monitor Supabase database performance
- [ ] Review error logs if any
- [ ] Check API response times
- [ ] Verify authentication is working
- [ ] Test core features periodically

## Environment Variable Reference

| Variable                 | Purpose                    | Example                      |
| ------------------------ | -------------------------- | ---------------------------- |
| `VITE_SUPABASE_URL`      | Supabase project URL       | `https://abc123.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Public anon key for client | `eyJhbGc...`                 |
| `GROQ_API_URL`           | Groq API endpoint          | `https://api.groq.com/...`   |
| `NODE_ENV`               | Environment                | `production`                 |

## Support Resources

- **Vercel Docs:** https://vercel.com/docs
- **Supabase Docs:** https://supabase.com/docs
- **Vite Docs:** https://vitejs.dev
- **Express Docs:** https://expressjs.com

## Summary of Changes

Files added/modified for Vercel deployment:

- ✅ **vercel.json** - Vercel configuration (new)
- ✅ **server/node-build.ts** - Fixed import path compatibility (modified)

No other changes needed! The application is ready for Vercel deployment.
