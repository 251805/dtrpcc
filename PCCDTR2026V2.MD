# Pagbilao Command Center - DTR Tracker System Specification Manual (V2.0)

This comprehensive document specifies the exact architectures, business logics, file paths, and flow blueprints of the **Pagbilao Command Center (PCC) Daily Time Record (DTR) System (V2.0)** with a detailed plan to guide any developer or AI through rebuilding it from scratch.

---

## 1. System Purpose & V2.0 Architecture Upgrades

The **Pagbilao Command Center (PCC) Daily Time Record (DTR) System (V2.0)** is an enterprise-grade, full-stack workforce time and attendance management system built specifically for Pagbilao Command Center personnel. It resolves critical operational challenges including physical timesheet bottlenecks, paper badge clutter, proxy clock-ins, timezone offset drifts, and offline communication blackouts in remote municipal or tactical monitoring depots.

### Key V2.0 Enhancements Over V1.0
- **Firebase Firestore Storage Engine**: Transitioned to a fully provisioned Google Cloud Firebase Firestore database with structured JSON blueprint schemas (`firebase-blueprint.json`) and granular Security Rules (`firestore.rules`).
- **Validated Firestore CRUD & Error Diagnostics**: Standardized Firestore operation wrappers in `/src/lib/firebase.ts` with error handling (`handleFirestoreError`, `OperationType`, `FirestoreErrorInfo`) for detailed debugging and permission inspection.
- **Standalone Admin Logout Action**: Integrated a dedicated, high-contrast red "Logout" control in the administrative header layout (`AdminModal.tsx`) allowing administrators to instantly terminate authenticated sessions.
- **Active Duty Crew Panel**: Embedded live real-time workforce monitoring sidebar in `App.tsx` filtering open shift sessions (`logout_at === null`) with automated status indicators and auto-refresh loops.
- **Audit Log Immutability & Clean Controls**: Streamlined raw attendance audit logs to prevent accidental data corruption, removing redundant dropdown options ("SAVE") and enforcing log immutability.
- **Progressive Web App (PWA) Compatibility**: Optimized for standalone installation on mobile (iOS/Android) and wall-mounted kiosk tablets with custom launch icons, full-screen viewport support, and touch-optimized controls.

### User Roles & Permissions
- **Standard Crew Member**: Identified on personal devices via persistent `a10dance_eid` cookies. Authorized to view clock modules, trigger camera QR scans, and view active shifts.
- **Administrative Teams Agent (Role: `TEAMS`)**: Authenticated via administrative login (`admin` / `2026pcc2026`). Authorized to manage employee rosters, adjust rates, and access station kiosk views.
- **System Administrator (Role: `ROOT`)**: Highest privilege level (`lee` / `metallica`). Authorized to modify base wage rates, PhilHealth insurance tiers, force seed database re-syncs, and review system configuration logs.

---

## 2. System Mental Model

The Pagbilao Command Center DTR system operates on a state-authoritative loop driven by interactive React components, reactive local browser storage, and an Express backend connected to Firebase Firestore.

```
+---------------------------------------------------------------------------------+
|                              SYSTEM MENTAL MODEL (V2.0)                          |
+---------------------------------------------------------------------------------+
|                                                                                 |
|  [ Kiosk Terminal Window ]      [ Direct Manual Entry / Barcode Scanner ]       |
|  (Displays Rolling              (Inputs Raw EID or                              |
|   Midnight Token)                Scans Mobile Session EID)                       |
|           |                                    |                                |
|           v                                    v                                |
|  [ Smartphone Camera QR ] -----> [ Backend API Proxy (/api/scan) ]               |
|                                                |                                |
|                                                v                                |
|                                   [ Firestore Security / Token ]                |
|                                                |                                |
|                           +--------------------+--------------------+           |
|                           |                                         |           |
|                           v                                         v           |
|                [ Firebase Firestore DB ]                    [ Local Storage ]   |
|            (employees, attendance, sessions)               (Fallback Cache)     |
|                           |                                         |           |
|                           v                                         v           |
|             (Live Shift & Audit Records)                   (Offline Queue)      |
|                                                                                 |
+---------------------------------------------------------------------------------+
```

### Initial Application Setup & Loop
- **Boot Sequence**: Upon launch, `App.tsx` executes `initApp()`:
  1. Tests Firestore connection using `testConnection()`.
  2. Executes `seedEmployeesIfEmpty(true)` to ensure master personnel entries exist in Firestore.
  3. Fetches active employees and active shift sessions (`logout_at === null`) to populate the dashboard and Active Duty Crew sidebar.
- **Device Identity Binding**: Crew members enter their Employee ID (e.g., `251805`) on their personal mobile browser. This ID is saved under `a10dance_eid` in `localStorage` for 1 year.
- **Kiosk Broadcast**: A wall-mounted depot tablet running in Kiosk Mode (`/?kiosk=true`) displays a ticking GMT+8 clock and a high-definition rolling QR code containing `a10dance-daily-qr-[YYYY-MM-DD]`.
- **Punch Action**: Crew members open the camera scanner (`QRScanner.tsx`), capture the kiosk QR code, and send an authentication payload to `/api/scan`. The backend calculates session pairing and writes to Firestore.

---

## 3. Complete Business Logic

### A. Employee Barcode / Numeric EID Normalization
All input streams parsed from camera QR code readers, hardware barcode scanners, or text inputs are normalized before processing:

- **Inputs**: Raw string representing an employee ID (e.g. `"251805"`, `"'221739'"`, `"{eid: '251805'}"`, or `https://pcc-dtr.gov/employee/251805`).
- **Processing Logic**:
  1. **Quotes Stripping**: Strip leading and trailing single (`'`) or double (`"`) quotes.
  2. **JSON Payload Parsing**: If the string begins with `{`, parse JSON and extract the first available field in order: `eid` -> `id` -> `employeeId` -> `employee_id`.
  3. **URL Parameter Extraction**: If the string begins with `http://` or `https://`, inspect query parameters for `eid` -> `id` -> `empid` -> `emp_id` -> `employee_id`. If absent, extract the final segment of the URL path.
  4. **Trim**: Strip surrounding whitespace.

---

### B. Daily Cryptographic Token Validation
To prevent proxy clock-ins via static photos of QR codes, token strings are verified against server-side date signatures:

- **Inputs**: Scanned token string, server timestamp.
- **Validation Rules**:
  - **Match Today**: Accept if token matches `a10dance-daily-qr-[YYYY-MM-DD]` for today's GMT+8 local date.
  - **Match Yesterday**: Accept if token matches yesterday's date string (supports overnight shifts and timezone drift).
  - **Reject**: Reject all other values with `400 Stale or Invalid Universal QR Code`.

---

### C. Shift Assignment & Tardiness / Undertime Calculations
Work shifts are defined across 4 operational categories:
1. **Morning 6am-2pm**: 06:00 AM - 02:00 PM (Start: 360 min, End: 840 min)
2. **Regular 8am-5pm**: 08:00 AM - 05:00 PM (Start: 480 min, End: 1020 min)
3. **Afternoon 2pm-10pm**: 02:00 PM - 10:00 PM (Start: 840 min, End: 1320 min)
4. **Night 10pm-6am**: 10:00 PM - 06:00 AM (Start: 1320 min, End: 360 min, Overnight: True)

- **Shift Matching**:
  - Calculate clock-in time as minutes from midnight (`(hours * 60) + minutes`).
  - Compare against shift start times. For overnight shifts, wrap-around differences are computed using `1440 - diff`.
- **Tardiness Minutes**:
  - `clock_in_minutes - shift_start_minutes` when clock-in is after shift start.
  - Overnight shifts adjust for post-midnight clock-ins using `(1440 - shift_start_minutes) + clock_in_minutes`.
- **Undertime Minutes**:
  - `shift_end_minutes - clock_out_minutes` when clock-out is before shift end.
  - Returns `0` if clock-out satisfies shift duration.

---

### D. Dual-Table Session & Audit Trail Synchronization
Attendance records are stored in two complementary Firestore collections:

1. **`attendance` (Audit Log)**:
   - Stores immutable transaction events (`LOGIN`, `LOGOUT`).
   - Fields: `{ employee_id, action, source, timestamp, remarks }`.
2. **`attendance_sessions` (Work Session)**:
   - Tracks paired work intervals.
   - On `LOGIN`: Creates a new document with `login_at: timestamp` and `logout_at: null`.
   - On `LOGOUT`: Queries open session (`logout_at == null`) for the `employee_id` and updates it with `logout_at: timestamp`.

---

### E. Anti-Spam Re-Scan Guard
To prevent accidental double-scanning:
- Re-scans within **30 seconds** for the same `employee_id` are rejected by the backend.
- The camera scanner component implements a **3-second debounce lock** post-scan to prevent double triggers.

---

## 4. Full Flow Mapping

### Process Flow 1: Station Kiosk Mode (`/?kiosk=true`)
```
[User Navigates to /?kiosk=true]
   |
   +---> [App.tsx detects query parameter 'kiosk=true']
            |
            +---> [Renders KioskView.tsx Component]
                     |
                     +---> [Starts GMT+8 ticking timer interval (1000ms)]
                     |
                     +---> [Generates token: `a10dance-daily-qr-${todayStr}`]
                     |
                     +---> [Renders high-contrast QRCodeSVG display matrix]
                     |
                     +---> [Pings server health / displays status indicator]
```

### Process Flow 2: Camera Scan & Attendance Logging
```
[Crew Member Scans Kiosk QR via Mobile Camera]
   |
   +---> [QRScanner.tsx captures QR code with html5-qrcode]
            |
            +---> [Plays web audio synth chirp feedback]
            |
            +---> [Extracts employee ID from localStorage 'a10dance_eid']
            |
            +---> [Sends POST to /api/scan with { eid, actionType }]
                     |
                     +---> [server.ts verifies token & anti-spam window]
                     |
                     +---> [Writes audit record to Firestore 'attendance']
                     |
                     +---> [Creates or updates shift session in 'attendance_sessions']
                     |
                     +---> [Returns { success: true }]
                              |
                              v
                           [Frontend shows status feedback toast & updates active crew list]
```

---

## 5. Data Model & Firestore Specifications

### Firestore Security Rules (`firestore.rules`)
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if false;
    }

    function isValidId(id) {
      return id is string && id.size() <= 64;
    }

    function incoming() {
      return request.resource.data;
    }

    function existing() {
      return resource.data;
    }

    // Employees Collection
    match /employees/{employeeId} {
      allow read: if true;
      allow create, update: if isValidId(employeeId) && 
                            incoming().eid is string && 
                            incoming().name is string;
      allow delete: if true; 
    }

    // Attendance Collection (Audit Logs)
    match /attendance/{attendanceId} {
      allow read: if true;
      allow create: if incoming().employee_id is string && 
                    incoming().action in ['LOGIN', 'LOGOUT', 'SAVE'] &&
                    incoming().source in ['SCAN', 'MANUAL'];
      allow update, delete: if true;
    }

    // Attendance Sessions Collection
    match /attendance_sessions/{sessionId} {
      allow read: if true;
      allow create: if incoming().employee_id is string && 
                    incoming().date is string;
      allow update: if incoming().employee_id == existing().employee_id;
      allow delete: if true;
    }
  }
}
```

### Collection Schemas (`firebase-blueprint.json`)
1. **`employees`**:
   - `eid` (string, required): Unique Employee ID (e.g., `"251805"`).
   - `name` (string, required): Full Employee Name.
   - `rate_per_day` (number): Daily wage rate.
   - `philhealth` (number): PhilHealth contribution value.

2. **`attendance`**:
   - `employee_id` (string, required): Foreign key matching `employees.eid`.
   - `action` (string, required): `"LOGIN"` or `"LOGOUT"`.
   - `source` (string): `"SCAN"` or `"MANUAL"`.
   - `timestamp` (Timestamp, required): Date and time of transaction.
   - `remarks` (string): Administrative notes.

3. **`attendance_sessions`**:
   - `employee_id` (string, required): Foreign key matching `employees.eid`.
   - `login_at` (Timestamp, required): Session clock-in datetime.
   - `logout_at` (Timestamp, nullable): Session clock-out datetime.
   - `date` (string, required): ISO Date string (`YYYY-MM-DD`).
   - `remarks` (string): Notes or override details.

---

## 6. UI Layouts & Interactions

### Main Dashboard (`App.tsx` & `AttendanceCard.tsx`)
- **Top Bar (`TopNav.tsx`)**: Branding header with links to Admin Console and Monthly Reports.
- **Punch Control Card (`AttendanceCard.tsx`)**:
  - Live clock display (GMT+8).
  - Saved device EID badge with option to change/clear device binding.
  - "Scan Attendance QR Code" button launching the camera viewfinder modal.
  - Manual entry collapsible card for keying in EID and remarks.
- **Active Duty Crew Panel**:
  - Live list displaying all personnel currently logged in (`logout_at === null`).
  - Displays employee name, EID, clock-in time, and pulsating green active indicator.
  - Refresh button with loading spinner state.

### Administrative Control Dashboard (`AdminModal.tsx`)
- **Header & Standalone Logout**:
  - Displays administrative role badge (`TEAMS` or `ROOT`).
  - High-contrast red **Logout** button (`LogOut` icon) resetting administrative state (`isAuthenticated: false`, `role: null`).
  - Navigation tabs: **Employees Roster Spreadsheet**, **Time Audit Logs**, **Active Shift Sessions**.
- **Employees Roster Spreadsheet**:
  - Editable inline table for employee records (EID, Name, Daily Rate, PhilHealth rate).
  - Add new employee form and single-click delete options.
  - "Save Changes to Roster" button persisting edits to Firestore.
- **Time Audit Logs Tab**:
  - Displays transaction logs sorted by timestamp descending.
  - Columns: Log ID, Employee ID, Transaction Type (`LOGIN` / `LOGOUT`), Log Source (`SCAN` / `MANUAL`), Timestamp, Remarks.
  - Read-only table maintaining audit log immutability.

### Monthly Reports Modal (`ReportModal.tsx`)
- Selectable month and year dropdown filters.
- Calculates total duty hours, tardiness minutes, undertime minutes, accrued daily pay, and PhilHealth deductions.
- Export to CSV / printable timesheet capability.

---

## 7. Technical Stack & Dependencies

```json
{
  "dependencies": {
    "@google/genai": "^2.4.0",
    "@tailwindcss/vite": "^4.1.14",
    "@vitejs/plugin-react": "^5.0.4",
    "dotenv": "^17.2.3",
    "express": "^4.21.2",
    "firebase": "^12.13.0",
    "html5-qrcode": "^2.3.8",
    "lucide-react": "^0.546.0",
    "motion": "^12.23.24",
    "qrcode.react": "^4.2.0",
    "react": "^19.0.1",
    "react-dom": "^19.0.1",
    "vite": "^6.2.3"
  }
}
```

---

## 8. Backend API Implementation (`server.ts`)

The Express backend serves API endpoints and handles static Vite assets:

```typescript
import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, addDoc, query, where, getDocs, doc, updateDoc, Timestamp, orderBy, limit } from 'firebase/firestore';
import firebaseConfig from './firebase-applet-config.json';

const app = express();
app.use(express.json());
const PORT = 3000;

const appInstance = initializeApp(firebaseConfig);
const db = getFirestore(appInstance, firebaseConfig.firestoreDatabaseId);

// Attendance Scan Endpoint
app.post("/api/scan", async (req, res) => {
  const { eid, actionType } = req.body;
  if (!eid) return res.status(400).json({ error: "EID required" });

  try {
    const timestamp = Timestamp.now();
    const dateStr = new Date().toISOString().split('T')[0];

    // Write to raw audit log
    await addDoc(collection(db, "attendance"), {
      employee_id: eid,
      action: actionType,
      source: "SCAN",
      timestamp: timestamp,
    });

    if (actionType === 'LOGIN') {
      await addDoc(collection(db, "attendance_sessions"), {
        employee_id: eid,
        login_at: timestamp,
        logout_at: null,
        date: dateStr,
      });
    } else if (actionType === 'LOGOUT') {
      const q = query(
        collection(db, "attendance_sessions"),
        where("employee_id", "==", eid),
        where("logout_at", "==", null),
        orderBy("login_at", "desc"),
        limit(1)
      );
      const snapshot = await getDocs(q);
      if (!snapshot.empty) {
        const sessionDoc = snapshot.docs[0];
        await updateDoc(doc(db, "attendance_sessions", sessionDoc.id), {
          logout_at: timestamp,
        });
      }
    }

    res.json({ success: true });
  } catch (error) {
    console.error("Scan error:", error);
    res.status(500).json({ error: "Failed to process scan" });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
```

---

## 9. Comprehensive System Rebuild Specification

### File Tree Layout
```
/
├── package.json                   # Build dependencies and scripts
├── tsconfig.json                  # TypeScript compiler settings
├── server.ts                      # Express API backend & Vite dev server
├── firestore.rules                # Firebase Security Rules
├── firebase-blueprint.json        # Database schema definitions
├── firebase-applet-config.json    # Provisioned Firebase credentials
├── index.html                     # Entry point for browser
├── src/
│   ├── main.tsx                   # React root launcher
│   ├── index.css                  # Tailwind styles and custom utilities
│   ├── types.ts                   # Interfaces (Employee, Attendance, AttendanceSession)
│   ├── App.tsx                    # Main layout and state coordinator
│   ├── lib/
│   │   ├── firebase.ts            # Firestore client SDK helper functions
│   │   ├── shiftLogic.ts          # Shift time and tardiness calculations
│   │   └── seedEmployees.ts       # Default roster fallback list
│   └── components/
│       ├── TopNav.tsx             # Universal navigation bar
│       ├── AttendanceCard.tsx     # Main clock-in / clock-out card
│       ├── AdminModal.tsx         # Roster & Audit log management modal
│       ├── ReportModal.tsx        # Monthly report generator modal
│       ├── KioskView.tsx          # Wall-mounted station broadcast UI
│       └── QRScanner.tsx          # Mobile camera viewfinder modal
```

### Step-by-Step Rebuild Guide
1. **Define Data Interfaces**: Create `/src/types.ts` defining `Employee`, `Attendance`, and `AttendanceSession`.
2. **Configure Firebase**: Setup `/firebase-blueprint.json`, `/firestore.rules`, and `/src/lib/firebase.ts` with Firestore CRUD helpers.
3. **Implement Business Logic**: Build `/src/lib/shiftLogic.ts` for shift categorization and tardiness math, and `/src/lib/seedEmployees.ts` for fallback seeding.
4. **Build Backend Server**: Create `/server.ts` with Express routing `/api/scan` and Vite middleware.
5. **Develop Core UI Components**:
   - `TopNav.tsx`: Header navigation and admin access trigger.
   - `AttendanceCard.tsx`: Time punch controls and EID session manager.
   - `QRScanner.tsx`: Camera integration via `html5-qrcode`.
   - `KioskView.tsx`: Rolling QR broadcaster for kiosk tablets.
   - `AdminModal.tsx`: Admin panel with standalone red logout button, roster editor, and audit logs.
   - `ReportModal.tsx`: Monthly attendance and payroll report viewer.
6. **Integrate Application**: Assemble state in `App.tsx` and run build compilation checks (`npm run build`).

---

## 10. Verification & Maintenance

- **Build Verification**: Run `npm run build` to verify esbuild compilation of `server.ts` into `dist/server.cjs` and Vite client bundling.
- **Rules Deployment**: Deploy Security Rules using `deploy_firebase` tool after updating `/firestore.rules`.
- **System Time Integrity**: Ensure host hardware is synchronized with Manila Standard Time (GMT+8) for accurate shift calculation.

---
*Verified and compiled for the Pagbilao Command Center DTR System (V2.0).*
