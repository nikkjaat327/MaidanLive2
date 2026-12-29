# MaidanLive — Development & Multi-Machine Setup Guide

MaidanLive is organized into four independent Node.js projects sharing one repository and one Express + Socket.IO + MongoDB backend:

| Directory | Purpose | Lockfile |
| --- | --- | --- |
| `/` (root) | Web Frontend (Vite + React 19 + Capacitor 8) & Backend (`server.ts`, Express + Socket.IO + MongoDB) | `package-lock.json` |
| `/mobile` | Expo Router Mobile App (Customer screens, Expo SDK 52 / React Native 0.76.6 / React 18.3.1) | `mobile/package-lock.json` |
| `/desktop/obs-bridge` | Windows Electron OBS Studio & MediaMTX Bridge | `desktop/obs-bridge/package-lock.json` |
| `/deploy/obs-agent` | Lightweight Node.js OBS WebSocket v5 Agent | `deploy/obs-agent/package-lock.json` |

---

## Standard Toolchain

- **Node.js**: `22 LTS` (`>=22.0.0 <25.0.0`, pinned in `.nvmrc` in every project)
- **npm**: `>=10.0.0` (standard package manager across Windows and CI)
- **Rule**: Never use `--force` or `--legacy-peer-deps`, never delete lockfiles, and never commit `node_modules/`, `.env`, or `.expo/`.

---

## Setup on a New Windows PC (PowerShell)

### 1. Install Node.js 22 LTS
Install **Node.js 22 LTS** from [nodejs.org](https://nodejs.org/) (or via `nvm-windows`: `nvm install 22 && nvm use 22`). Verify:
```powershell
node -v   # v22.x.x
npm -v    # 10.x.x+
```

### 2. Clone the Repository
```powershell
git clone <YOUR_GITHUB_REPO_URL> MaidanLiveApp
cd MaidanLiveApp
```

### 3. Web & Backend Setup (root)
```powershell
npm ci
Copy-Item .env.example .env
# Fill in your MongoDB, JWT, Cloudinary, and other server env vars in .env
npm run verify    # runs typecheck + vite production build
npm run dev       # starts Express + Vite dev server on port 3000
```

### 4. Expo Mobile App Setup (`/mobile`)
```powershell
cd mobile
npm ci
Copy-Item .env.example .env
# Edit mobile/.env with your actual backend URL:
#   Deployed HTTPS backend:
#     EXPO_PUBLIC_API_BASE_URL=https://api.yourdomain.com/api
#     EXPO_PUBLIC_SOCKET_URL=https://api.yourdomain.com
#   Local backend (real phone on same Wi-Fi):
#     EXPO_PUBLIC_API_BASE_URL=http://<YOUR_PC_LAN_IP>:3000/api
#     EXPO_PUBLIC_SOCKET_URL=http://<YOUR_PC_LAN_IP>:3000
#   Local backend (Android Emulator):
#     EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:3000/api
#     EXPO_PUBLIC_SOCKET_URL=http://10.0.2.2:3000

npm run verify    # runs expo install --check, expo-doctor, typecheck, and lint
npx expo start    # start Expo (use -c to clear cache after editing .env)
```

### 5. Optional OBS Companion Apps
```powershell
# Desktop Electron Bridge
cd desktop\obs-bridge
npm ci
npm run verify

# Lightweight Node.js OBS Agent
cd deploy\obs-agent
npm ci
npm run verify
```

---

## Pulling Latest Changes from GitHub

Whenever you run `git pull`:
1. Check whether `package.json` or `package-lock.json` changed in any directory (root, `mobile/`, `desktop/obs-bridge/`, `deploy/obs-agent/`).
2. If changed, reinstall cleanly in that directory using **`npm ci`**:
   ```powershell
   npm ci
   ```
   *(If `mobile/.env` or Expo dependencies changed, restart with `npx expo start -c`.)*
3. Run `npm run verify` before building or committing.

---

## Dependency Hygiene Rules

- **Expo SDK packages**: Always add/update mobile native packages with `npx expo install <pkg>` inside `/mobile`, never with arbitrary `npm install <pkg>@latest`.
- **Root / Backend**: Only upgrade packages intentionally, test `npm run verify`, and commit both `package.json` and `package-lock.json` together.
- **Note on `bun.lock`**: A legacy `bun.lock` exists at the repository root. Use `npm` and `package-lock.json` for reproducible installs across Windows and GitHub Actions CI.
- **Automated CI**: `.github/workflows/ci.yml` validates Web/Backend, Expo Mobile, and OBS companion apps on every push and pull request to `main`. `.github/workflows/android-build.yml` uses `npm ci` for reproducible Capacitor Android builds.
