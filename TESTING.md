# PeakReadiness — Local Testing Guide

## Quick Start

```bash
# 1. Install dependencies
cd /mnt/agents/output/app
npm install

# 2. Run the dev server
npm run dev

# 3. Open in browser
# http://localhost:5173
```

---

## 1. Install Dependencies

### Prerequisites
- Node.js 18+ (tested on Node 20)
- npm 9+

### Install
```bash
cd /mnt/agents/output/app
npm install
```

### Verify installation
```bash
npm ls react react-router-dom recharts lucide-react
# Should show all packages installed, no ERR!
```

---

## 2. Run the App Locally

### Development mode (hot reload)
```bash
npm run dev
# Opens on http://localhost:5173
```

### Production build (test the actual deployable output)
```bash
npm run build
# Output goes to dist/
# Preview it:
npx serve dist -l 4173
# Open http://localhost:4173
```

### Build verification
```bash
ls dist/
# Should contain:
#   index.html
#   assets/
#   manifest.json
#   sw.js
#   icon-192.png, icon-512.png
#   maskable-icon-192.png, maskable-icon-512.png
```

---

## 3. Check Every Page

### Page Navigation Table

| Page | Route | How to Access | What to Check |
|------|-------|---------------|---------------|
| Dashboard | `/#/` | Default landing | Status card, 6 metric cards, weekly summary, strain bar chart |
| Today | `/#/today` | Tap "Today" in bottom nav | Readiness card, training card, workout list, coach note |
| Week | `/#/week` | Tap "Week" in bottom nav | Weekly status card, 6 metrics, load comparison, 7-day breakdown, coach summary |
| Trends | `/#/trends` | Tap "Trends" in bottom nav | 6 charts + trend interpretation card |
| Settings | `/#/settings` | Tap "Settings" in bottom nav | Profile, sport focus, weekly goal, scoring settings, WHOOP, about |
| Session Detail | `/#/sessions/{id}` | Tap any workout pill/card | Header, metrics, HR zones, day context, interpretation, next-day adjustment |

### Navigation flow to test
```
1. Open http://localhost:5173 → Dashboard loads
2. Tap "Today" → Today page loads with today's data
3. Tap a workout card → Session detail opens
4. Tap back arrow → Returns to Today page
5. Tap "Week" → Week page loads with 7-day breakdown
6. Tap a workout pill → Session detail opens
7. Tap "Trends" → 6 charts visible
8. Scroll to bottom → Trend interpretation card visible
9. Tap "Settings" → Settings page loads
10. Tap each selection row → Bottom sheet opens, selection works
11. Tap "Home" → Back to Dashboard
```

---

## 4. Test Mock Data

### Verify data exists
```
Dashboard should show:
  - A status card (not loading spinner)
  - Recovery score between 20-98
  - HRV between 35-90
  - Rest HR between 40-58
  - Strain between 0-21
  - Sleep performance between 45-98
  - Load ratio between 0.3-1.5
```

### Test data persistence
```
1. Open Dashboard → note the Recovery score
2. Refresh the page (F5)
3. Same Recovery score should appear (data persisted in localStorage)
4. Open DevTools → Application → Local Storage → localhost:5173
5. Look for key "pr:data2" → should contain JSON array of 60 days
```

### Test data reset
```
1. Go to Settings
2. Tap "Reset All Data"
3. Confirm the dialog
4. Page should reload
5. Dashboard should still show data (regenerated with new seed)
6. Check localStorage → "pr:data2" should have fresh data
```

### Test data count
```javascript
// In DevTools console:
JSON.parse(localStorage.getItem('pr:data2')).length
// Expected: 60
```

---

## 5. Test the Scoring Engine

### Verify all 6 statuses can appear

The scoring engine produces 6 possible statuses. Here's how to verify each:

| Status | Colour | How to Trigger | Check |
|--------|--------|----------------|-------|
| Ready to Push | Lime (#D9FF00) | Recovery >= 80, load ratio 0.7-1.1, no consecutive hard days | Status card background is lime green |
| Productive | Green (#22C55E) | Recovery >= 65, load ratio 0.6-1.0 | Status card background is green |
| Maintain | Amber (#F59E0B) | Recovery >= 50, load ratio 0.5-0.9 | Status card background is amber |
| Recover | Orange (#F97316) | Recovery < 50 or load ratio > 1.15 | Status card background is orange |
| Overreaching Risk | Red (#EF4444) | Recovery < 35 + high load ratio, or 3+ consecutive hard days | Status card background is red |
| Underloaded | Grey (#94A3B8) | Recovery >= 65 but load ratio < 0.45 and < 4 sessions | Status card background is grey |

### Check scoring with different settings
```
1. Go to Settings → set Risk Sensitivity to "Conservative"
2. Go to Dashboard → thresholds are tighter (lower overreaching threshold)
3. Go to Settings → set Risk Sensitivity to "Aggressive"
4. Go to Dashboard → thresholds are looser (higher tolerance)
```

### Verify confidence score
```
- Status card should show "XX% confidence" in top-right corner
- Range: 40-95%
- Higher with more data (42+ days = +15%)
```

### Check risk flags
```
1. Look for "Noticed" section on Dashboard
2. Should show coloured pill chips for any active risk flags
3. Flags include: Low Recovery, Declining HRV, Elevated RHR, etc.
```

---

## 6. Test Mobile Responsiveness

### Method 1: Chrome DevTools Device Mode
```
1. Open http://localhost:5173
2. Press F12 → DevTools
3. Click the device toggle icon (or Ctrl+Shift+M)
4. Select "iPhone 14 Pro" (393 × 852)
5. Refresh the page
6. Check:
   - Content fits within 393px width, no horizontal scroll
   - Bottom nav is sticky and visible
   - Cards are full-width with proper padding
   - Text is readable (no zoom needed)
   - Strain bar chart fits
   - Bottom sheet overlays correctly
```

### Method 2: Test multiple device widths
```
Test these viewports in Chrome DevTools:
- iPhone SE: 375 × 667
- iPhone 14 Pro: 393 × 852
- iPhone 14 Pro Max: 430 × 932
- Samsung Galaxy S22: 360 × 780
- iPad Mini: 768 × 1024

On each: scroll through all pages, tap all interactive elements.
```

### Method 3: Real device
```
1. Find your machine's IP: ipconfig (Windows) or ifconfig (Mac)
2. Run: npm run dev -- --host
3. On your phone, open: http://YOUR_IP:5173
4. Pinch-zoom should be disabled (maximum-scale=1.0)
5. Bottom nav should not be covered by OS gesture bar
```

### Mobile-specific checks
```
- [ ] No horizontal scrolling on any page
- [ ] Bottom nav always visible and tappable
- [ ] Cards have rounded corners (rounded-3xl)
- [ ] Touch targets are at least 44px tall
- [ ] Bottom sheet slides up smoothly
- [ ] Back button on Session Detail is sticky
- [ ] Text is readable without zooming
- [ ] Safe area insets work (padding-bottom for home indicator)
```

---

## 7. Test PWA Manifest

### Test in Chrome
```
1. Open http://localhost:5173
2. Press F12 → DevTools → Application tab
3. Click "Manifest" in left sidebar
4. Verify:
   - Identity:
     [ ] Name: "PeakReadiness"
     [ ] Short name: "PR"
     [ ] Description is present
   - Presentation:
     [ ] Display: "standalone"
     [ ] Theme color: #F4F6F3
     [ ] Background color: #F4F6F3
     [ ] Orientation: "portrait"
   - Icons:
     [ ] icon-192.png listed (192x192)
     [ ] icon-512.png listed (512x512)
     [ ] maskable-icon-192.png listed with purpose "maskable"
     [ ] maskable-icon-512.png listed with purpose "maskable"
   - All icon sizes load without 404 errors
```

### Test Service Worker
```
1. DevTools → Application → Service Workers
2. Verify:
   [ ] sw.js is registered
   [ ] Status shows "activated and is running"
   [ ] "Update on reload" is unchecked
3. Go offline (DevTools → Network → Offline)
4. Refresh the page
5. Should show offline fallback page with PR logo
6. Re-enable network → refresh → app works again
```

### Test install prompt (Chrome desktop)
```
1. Open Chrome at http://localhost:5173
2. Look for install icon in address bar (computer with arrow)
3. Click it → "Install PeakReadiness"
4. App opens as standalone window, no browser chrome
5. Close and reopen from desktop/taskbar shortcut
```

### Lighthouse PWA audit
```
1. DevTools → Lighthouse tab
2. Check "Progressive Web App"
3. Click "Analyze page load"
4. Target: All checks green (100% PWA score)
```

---

## 8. Common Errors and Fixes

### Error: `Cannot find module '@/components/...'`
**Cause**: Path alias not resolving.
**Fix**: Check `tsconfig.json` has `"paths": { "@/*": ["./src/*"] }` and `vite.config.ts` has the corresponding alias.

### Error: `Cannot find module 'recharts'` or `lucide-react`
**Cause**: Dependencies not installed.
**Fix**: `npm install`

### Error: `npm run dev` port already in use
**Fix**: `npm run dev -- --port 3001`

### Error: Blank page, console shows "Cannot read property of undefined"
**Cause**: localStorage has corrupted or old data format.
**Fix**: Open DevTools → Application → Local Storage → delete all `pr:*` keys → refresh.

### Error: Changes not showing after edit
**Fix**: The dev server has HMR but sometimes needs a manual refresh (F5).

### Error: `module not found` for WHOOP files
**Cause**: Barrel export issue.
**Fix**: Check `src/lib/whoop/index.ts` exports the missing function.

### Error: TypeScript errors about unused variables
**Cause**: Strict mode.
**Fix**: Prefix with underscore (e.g., `_unusedVar`) or remove the variable.

### Error: PWA install button not showing
**Cause**: Manifest not served, or page not served over HTTPS (required for install prompt).
**Fix**: Check `dist/manifest.json` exists. For local testing, use `npx serve` which serves over localhost (browsers relax HTTPS for localhost).

### Error: Service Worker not registering
**Cause**: `sw.js` not in dist output.
**Fix**: Check `public/sw.js` exists before build. Vite copies `public/` contents to `dist/` automatically.

### Error: WHOOP "Connect" button greyed out
**Expected**: This is correct when `VITE_WHOOP_CLIENT_ID` is not set.
**To enable**: Copy `.env.example` to `.env` and set `VITE_WHOOP_CLIENT_ID=your_id`.

---

## QA Checklist Table

| # | Feature | What to Test | Expected Result | Pass |
|---|---------|-------------|-----------------|------|
| 1 | **App loads** | Open root URL | Dashboard renders without errors, no blank screen | |
| 2 | **Bottom nav** | Tap each nav item (Home, Today, Week, Trends, Settings) | Each page loads, active indicator shows correctly | |
| 3 | **Status card** | View Dashboard status card | Shows label, colour, confidence %, coach note, next action | |
| 4 | **Status colours** | Check all 6 status colours appear over time | Each of Push/Productive/Maintain/Recover/Overreaching/Underloaded appears | |
| 5 | **Today's metrics** | View Dashboard metric cards | 6 cards: Recovery, HRV, Rest HR, Sleep, Strain, Load Ratio — all have values | |
| 6 | **Weekly summary** | View Dashboard "This Week" section | Shows Sessions, Hard Days, Easy Days, Rest Days, strain bar chart | |
| 7 | **Risk flags** | Check Dashboard "Noticed" section | Shows coloured pills for any active risk flags | |
| 8 | **Today page** | View Today page | Shows Readiness card, Training card, workout list, coach note | |
| 9 | **Workout cards** | Tap a workout on Today page | Navigates to Session Detail with full data | |
| 10 | **Session detail** | View a session detail page | Shows header, metrics, HR zones, interpretation, next-day adjustment | |
| 11 | **Session back button** | Tap back arrow on Session Detail | Returns to previous page | |
| 12 | **Week page** | View Week page | Shows weekly status, 6 metrics, load comparison, 7-day list, coach summary | |
| 13 | **Week workout pills** | Tap a workout pill in day-by-day list | Navigates to Session Detail | |
| 14 | **Trends charts** | View Trends page | 6 charts visible: Recovery, HRV, RHR, Strain, Load vs Baseline, Sleep | |
| 15 | **Trend interpretation** | Scroll to bottom of Trends | Dark card with contextual interpretation text | |
| 16 | **Settings profile** | View Settings | Shows name, sport focus badge, 4 profile stats | |
| 17 | **Sport focus** | Tap Sport Focus → select different option | Sheet opens, selection updates profile badge | |
| 18 | **Weekly goal** | Tap Weekly Goal → select different option | Selection updates, persists after refresh | |
| 19 | **Main objective** | Tap Main Objective → select different option | Selection updates, persists after refresh | |
| 20 | **Baseline period** | Tap Baseline Period → select 60 days | Selection updates, persists after refresh | |
| 21 | **Risk sensitivity** | Tap Risk Sensitivity → select Conservative | Selection updates, scoring thresholds tighten | |
| 22 | **Settings persist** | Change settings → refresh page | Settings retain new values | |
| 23 | **Scoring reacts to settings** | Set Conservative → check Dashboard | Status may change due to tighter thresholds | |
| 24 | **WHOOP section** | View WHOOP Connection in Settings | Shows "Mock Data Mode" with disabled button | |
| 25 | **WHOOP disabled** | Tap Connect WHOOP (greyed) | No action (button is disabled) | |
| 26 | **Data reset** | Tap "Reset All Data" → confirm | Page reloads, data regenerated | |
| 27 | **localStorage** | Check DevTools Application → Local Storage | `pr:data2` key exists with 60 days of data | |
| 28 | **Mobile layout** | Use Chrome DevTools iPhone 14 Pro | No horizontal scroll, all content fits 393px | |
| 29 | **Bottom nav sticky** | Scroll on Dashboard | Bottom nav stays fixed at bottom | |
| 30 | **Bottom sheet** | Tap any selection row in Settings | Sheet slides up from bottom, backdrop visible | |
| 31 | **PWA manifest** | DevTools → Application → Manifest | All fields populated, icons listed | |
| 32 | **Service worker** | DevTools → Application → Service Workers | sw.js registered and active | |
| 33 | **Offline fallback** | Go offline → refresh page | Shows offline page with PR logo + Retry button | |
| 34 | **Icons** | Check `dist/icon-192.png` and `dist/icon-512.png` | Files exist, valid PNG images | |
| 35 | **App info** | View About section in Settings | Shows PeakReadiness, PR, MVP 1.0, disclaimer | |
| 36 | **No console errors** | Open DevTools Console on every page | Zero red errors, zero warnings about missing keys | |

### Scoring Engine QA (Deep Check)

| # | Test | How | Expected | Pass |
|---|------|-----|----------|------|
| 37 | **6 statuses trigger** | Scroll through 60 days of data in Trends | All 6 status labels appear at least once | |
| 38 | **Recovery score range** | Check multiple days | Recovery: 20-98, HRV: 35-90, RHR: 40-58 | |
| 39 | **Strain cap** | Check highest strain day | Never exceeds 21.0 | |
| 40 | **Load ratio** | Check Dashboard load ratio | Between 0.3 and 1.5 for realistic data | |
| 41 | **Coach notes** | Check 5+ different days | Notes are contextual, not generic — mention HRV, RHR, sleep, load | |
| 42 | **Consecutive hard days** | Check Week page after 3+ hard days | Warning banner appears in "This Week" section | |
| 43 | **Week status** | Check Week page weekly status | One of 6 labels: Building/Balanced/Underloaded/High Load/Overreaching/Recovery Week | |
| 44 | **Coach summary** | Check Week page coach cards | 3 cards: What Went Well, Watch For, Suggested Adjustment — all have text | |
| 45 | **Session interpretation** | View 3+ different session types | Interpretations vary: Controlled Aerobic, High-Strain, Light Session, etc. | |
| 46 | **HR zones** | View Session Detail for any workout | 5 zone rows with coloured bars, percentages, minutes | |
| 47 | **Next-day adjustment** | View sessions with different strain levels | Adjustments vary: Go Easy/Normal Training/Ready to Go/Priority Recover | |
| 48 | **Trend interpretation** | View Trends page | Card shows contextual text based on actual 30-day trends | |
| 49 | **Saved toast** | Change any setting | Black "Saved" toast appears top-center for 1.5s | |
| 50 | **No memory leaks** | Navigate between all pages 10x | No slowdown, no growing memory in Performance tab | |

---

## Quick Reference: Keyboard Shortcuts

| Action | Shortcut |
|--------|----------|
| DevTools | F12 |
| Device mode | Ctrl+Shift+M (in DevTools) |
| Hard refresh | Ctrl+F5 |
| Clear cache & hard reload | Hold refresh button in DevTools |
| Console | Ctrl+Shift+J |
| Network tab | Ctrl+Shift+E |
| Application/Storage | DevTools → Application tab |
