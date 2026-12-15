# BreatheWell - Render Deployment Guide

## Prerequisites
- GitHub account
- Render account (sign up at https://render.com - it's free)
- This repository pushed to GitHub

## Deployment Steps

### 1. Push to GitHub
If you haven't already pushed this code to GitHub:
```bash
cd breathewell
git add .
git commit -m "Prepare for Render deployment"
git push origin main
```

### 2. Deploy on Render

#### Option A: Using render.yaml (Recommended - Infrastructure as Code)
1. Go to https://render.com/dashboard
2. Click **"New +"** → **"Blueprint"**
3. Connect your GitHub repository
4. Render will automatically detect `render.yaml` and configure everything
5. Click **"Apply"** to deploy

#### Option B: Manual Setup
1. Go to https://render.com/dashboard
2. Click **"New +"** → **"Web Service"**
3. Connect your GitHub account and select the `breathewell` repository
4. Configure the service:
   - **Name**: breathewell (or any name you prefer)
   - **Region**: Oregon (Free) or any region
   - **Branch**: main
   - **Root Directory**: (leave empty)
   - **Runtime**: Python 3
   - **Build Command**: (leave empty)
   - **Start Command**: `python3 server.py`
   - **Plan**: Free
5. Add Environment Variables:
   - `HOST` = `0.0.0.0`
   - `PORT` = `10000`
   - `PYTHON_VERSION` = `3.11.0`
6. Click **"Create Web Service"**

### 3. Wait for Deployment
- Render will build and deploy your app (usually takes 2-5 minutes)
- You'll get a live URL like: `https://breathewell-xxxx.onrender.com`

### 4. Test Your Deployment
- Visit your Render URL
- Click **"Demo Sign In"** to test with demo patient data
- Verify all features work correctly

## Important Notes

### Free Tier Limitations
- Your app will spin down after 15 minutes of inactivity
- First request after inactivity may take 30-60 seconds to wake up
- 750 hours/month of free runtime (enough for most projects)

### Database Persistence
- SQLite database is stored in memory/temporary storage on Render
- **Data will be reset** when the service restarts or redeploys
- For production use, consider:
  - Upgrading to a paid plan with persistent disk
  - Using Render PostgreSQL (also has free tier)
  - Using an external database service

### Custom Domain (Optional)
- Go to your Render service settings
- Add your custom domain under "Custom Domain"
- Update your DNS records as instructed

### Environment Variables
If you need to change settings later:
1. Go to your Render dashboard
2. Select your service
3. Go to "Environment" tab
4. Add/edit variables

### Automatic Deployments
- Render automatically redeploys when you push to your GitHub branch
- You can disable this in service settings if needed

## Troubleshooting

### App won't start
- Check Render logs in dashboard
- Verify `HOST=0.0.0.0` is set (required for Render)
- Ensure Python version is 3.11 or higher

### Database issues
- Render's free tier uses ephemeral storage
- Demo data is re-seeded on each startup automatically

### Port issues
- Always use `PORT` environment variable on Render (defaults to 10000)
- Server code already reads from `os.environ.get("PORT")`

## Monitoring
- View logs in real-time from Render dashboard
- Monitor resource usage and uptime
- Set up status notifications in Render settings

## Support
- Render Docs: https://render.com/docs
- Community Forum: https://community.render.com
