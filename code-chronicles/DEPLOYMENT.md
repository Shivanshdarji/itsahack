# Vultr Deployment Guide

Follow these steps to deploy **Code Chronicles** to your Vultr VPS.

## Prerequisites
- A Vultr VPS (Ubuntu 22.04+ recommended)
- Node.js 20+ installed
- PM2 installed (`npm install -g pm2`)
- Git installed

## 1. Environment Setup
1. SSH into your VPS.
2. Clone your repository:
   ```bash
   git clone https://github.com/Shivanshdarji/GameOfCodesFinal.git
   cd GameOfCodesFinal
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Create your production environment file:
   ```bash
   cp .env.example .env.local
   nano .env.local
   ```
   *Add your Gemini and Supabase keys here.*

## 2. Build the Application
Compile the Next.js app for production:
```bash
npm run build
```

## 3. Launch with PM2
Start the multiplayer server and Next.js app together:
```bash
pm2 start ecosystem.config.js
```

## 4. Useful Commands
- **Check Status**: `pm2 status`
- **View Logs**: `pm2 logs code-chronicles`
- **Restart Application**: `pm2 restart code-chronicles`
- **Save Task List (for reboots)**: `pm2 save`

## 5. Reverse Proxy (Optional but Recommended)
For production, it is recommended to use **Nginx** as a reverse proxy to handle SSL (HTTPS) and port 80/443 mapping to port 3000.
