# Quick Deployment Checklist for Vercel

## ✅ Pre-Deployment Checklist

- [ ] Code is committed and pushed to GitHub/GitLab/Bitbucket
- [ ] Local build works: `npm run build` completes without errors
- [ ] `vercel.json` file exists in root
- [ ] `server/node-build.ts` uses proper path imports
- [ ] No hardcoded secrets in code
- [ ] `.env.local` is NOT committed (only `.env.example` if applicable)

## ✅ Vercel Setup Checklist

- [ ] Have a Vercel account (https://vercel.com)
- [ ] Imported project from Git repository
- [ ] Build settings are auto-detected from `vercel.json`

## ✅ Environment Variables in Vercel

Go to **Vercel Dashboard** → **Settings** → **Environment Variables**

Add these variables (mark for Production, Preview, and Development):

- [ ] `VITE_SUPABASE_URL` = Your Supabase URL (from Supabase dashboard)
- [ ] `VITE_SUPABASE_ANON_KEY` = Your Supabase anon key (from Supabase → Settings → API)
- [ ] `GROQ_API_URL` = Your Groq API endpoint (if using AI features)
- [ ] `NODE_ENV` = `production`

**To find Supabase credentials:**

1. Go to https://app.supabase.com
2. Open your project
3. Click Settings → API
4. Copy "Project URL" and "Anon public" key

## ✅ Deployment Steps

1. [ ] Click **"Deploy"** button in Vercel
2. [ ] Wait for build to complete (2-5 minutes)
3. [ ] Check deployment logs for errors
4. [ ] Click the deployment URL to open your app

## ✅ Post-Deployment Verification

Test that all features work:

**Core Functionality:**

- [ ] App loads without errors
- [ ] No 404 errors in console
- [ ] All CSS and styling works

**Authentication:**

- [ ] Can access `/login` page
- [ ] Can create new account (Sign Up)
- [ ] Can login with email/password
- [ ] User profile saved to Supabase

**API Routes:**

- [ ] Open browser console
- [ ] Run: `fetch('/api/ping').then(r => r.json()).then(console.log)`
- [ ] Should see: `{ message: "ping" }`

**Database (Supabase):**

- [ ] Go to Supabase → Tables → profiles
- [ ] Verify your user profile exists
- [ ] Verify data structure is correct

**Quiz Features (if applicable):**

- [ ] Can create a quiz
- [ ] Can take a quiz
- [ ] Quiz data saves to database
- [ ] Can view submissions

**AI Features (if using Groq):**

- [ ] Try "Generate Quiz with AI"
- [ ] Verify API calls work
- [ ] Check response in console

## ✅ Monitoring (After Deployment)

Set a reminder to check these weekly:

- [ ] Vercel Analytics for errors
- [ ] Supabase database performance
- [ ] API response times
- [ ] Error logs

## ✅ Enable Auto-Deployment (Optional)

For automatic deployment on every push:

1. [ ] Go to Vercel project Settings
2. [ ] Go to **Git**
3. [ ] Ensure "Deploy on push" is enabled
4. [ ] All future pushes to `main` will auto-deploy

## ❌ If Something Goes Wrong

**Build fails:**

- Check build logs in Vercel for error messages
- Run `npm run build` locally to debug
- Verify all dependencies are in `package.json`

**App loads but features don't work:**

- Check browser console for errors
- Verify environment variables are set (Vercel Settings)
- Check Supabase project is active

**API routes return 404:**

- Verify Express server started (check Vercel logs)
- Ensure `server/node-build.ts` is correct
- Try redeploying

**Cannot connect to Supabase:**

- Verify `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set
- Check credentials are correct (no typos/spaces)
- Verify Supabase project is active

## 📱 Mobile Testing (After Deployment)

After deployment, test on mobile:

- [ ] Responsive layout works
- [ ] Touch interactions work
- [ ] Forms are usable on mobile
- [ ] Performance is acceptable

## 🎉 You're Done!

Once all checklist items are complete, your app is successfully deployed to Vercel!

### Next Steps:

- Share the Vercel URL with your team
- Set up custom domain (optional)
- Configure analytics
- Plan monitoring schedule
