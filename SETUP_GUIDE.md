# QuiZen Setup Guide

## 1. Supabase Configuration

### Step 1: Create/Setup Your Supabase Project
1. Go to [https://supabase.com](https://supabase.com)
2. Create a new project or use an existing one
3. Copy your project URL and anon key

### Step 2: Run the Database Schema
1. Open your Supabase project dashboard
2. Go to **SQL Editor**
3. Click **New Query**
4. Copy and paste the entire content from `SUPABASE_SCHEMA.sql`
5. Click **Run**

This will create all necessary tables:
- `profiles` - User profiles with roles (student, teacher, official, admin)
- `quizzes` - Quiz metadata and details
- `questions` - Quiz questions
- `options` - MCQ options
- `attempts` - Quiz attempt records and scores
- `quiz_participants` - Track quiz access

### Step 3: Enable Authentication
1. Go to **Authentication** → **Providers**
2. Enable **Email** provider (should be enabled by default)
3. Configure email settings if needed

### Step 4: Set Environment Variables
Add these to your `.env.local` or environment variables in your hosting platform:

```env
VITE_SUPABASE_URL=your_supabase_url_here
VITE_SUPABASE_ANON_KEY=your_anon_key_here
```

**To find your credentials:**
- Go to Supabase Project Settings → API
- Copy the Project URL and anon key (public)

## 2. Features Implemented

### Authentication System
- ✅ Fast login/signup with optimized Supabase queries
- ✅ Support for 4 user roles: Student, Teacher, Official, Admin
- ✅ Session persistence with sessionStorage caching

### Dashboard
- ✅ Role-specific views:
  - **Student**: See quizzes attempted, average scores, best performance
  - **Teacher**: Create quizzes, track student submissions, view analytics
  - **Official**: Oversee platform metrics, user management
- ✅ Dynamic statistics based on user role
- ✅ Quick action cards for fast navigation

### Theming
- ✅ Dark/Light/System theme toggle in header
- ✅ Persistent theme preference (saved to localStorage)
- ✅ Smooth transitions between themes

### Neon Glow Effects
- ✅ Black neon cyan/magenta glow on hover
- ✅ Enhanced glow on mouse drag/touch
- ✅ Animated breathing glow effect
- ✅ Mobile-friendly touch support

## 3. Testing Credentials

To test the application:

1. **Create a test account**:
   - Go to `/login` → **Sign Up** tab
   - Choose a role (Student, Teacher, or Official)
   - Enter email and password
   - Click Sign Up

2. **Login**:
   - Go to `/login` → **Sign In** tab
   - Enter your email and password
   - Click Sign In

## 4. Project Structure

```
client/
├── pages/
│   ├── Login.tsx          - Login/SignUp page
│   ├── Dashboard.tsx      - Role-specific dashboard
│   └── ...
├── hooks/
│   ├── use-auth.tsx       - Authentication logic
│   ├── use-theme.tsx      - Theme management
│   └── use-glow-effect.tsx - Glow animation handler
├── components/
│   └── layout/
│       ├── Header.tsx     - Navigation with theme toggle
│       └── Footer.tsx
├── lib/
│   └── supabase.ts        - Supabase client
└── global.css             - Black neon theme & animations

shared/
└── api.ts                 - Shared types

server/
└── index.ts              - Express backend
```

## 5. Key Features

### Performance Optimizations
- Optimized Supabase queries (only select needed columns)
- Session caching with sessionStorage
- Parallel profile creation on signup for faster UX
- Indexed database queries for faster lookups

### Security
- Row-Level Security (RLS) enabled on all tables
- Users can only access their own data
- Profiles created during signup
- Secure authentication with Supabase auth

### User Experience
- Black neon cyan/magenta glow theme
- Smooth 300ms transitions
- Touch and drag glow activation
- Dark/light mode toggle
- Role-based UI customization
- Real-time feedback with toast notifications

## 6. Database Schema Overview

### Roles
- `student` - Takes quizzes, views results
- `teacher` - Creates quizzes, reviews student results
- `official` - Manages platform, approves quizzes
- `admin` - Full system access

### Quiz Types
- `practice` - Practice quizzes
- `test` - Formal tests
- `interview` - Interview preparation

### Quiz Modes
- `live` - Real-time quizzes with join code
- `assignment` - Assignment-based quizzes

### Question Types
- `mcq` - Multiple choice questions
- `true_false` - True/False questions
- `fill_in_blanks` - Fill in the blank questions

## 7. Environment Variables Reference

| Variable | Description | Example |
|----------|-------------|---------|
| `VITE_SUPABASE_URL` | Your Supabase project URL | `https://abc123.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Public anonymous key | `eyJhbGc...` |

## 8. Troubleshooting

### Issue: "Supabase is not configured"
- Check that `.env.local` has correct `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
- Restart dev server after updating env variables
- Verify credentials match your Supabase project

### Issue: Login is slow
- Check network connection
- Verify Supabase project is active
- Check browser console for errors

### Issue: Dark theme not persisting
- Clear localStorage and try again
- Check that localStorage is not disabled in browser

### Issue: Glow effects not showing
- Ensure CSS is properly loaded
- Check browser supports CSS filter effects
- Verify JavaScript is enabled

## 9. Next Steps

1. Set up environment variables
2. Run the SQL schema in Supabase
3. Test login/signup functionality
4. Create quizzes as a teacher
5. Take quizzes as a student
6. Monitor analytics in dashboard

## 10. Support

For issues or questions:
- Check the Supabase documentation: https://supabase.com/docs
- Review the code in `client/hooks/use-auth.tsx` for auth logic
- Check browser console for error messages
