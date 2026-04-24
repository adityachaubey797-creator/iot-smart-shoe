---
description: Run the Smart IoT Shoe Dashboard Application
---
Follow these steps to run the Next.js application that displays ESP32 telemetry from the Smart IoT Shoe.

## 1. Install Dependencies
Run npm install inside the project directory to install the required Next.js, Base UI, and Tailwind CSS dependencies.

## 2. Set Environment Variables (Optional)
If you require Twilio integration for emergency SMS alerts:
- Copy `.env.example` to `.env.local` (e.g. `cp .env.example .env.local`)
- Fill in your Twilio Account SID, Auth Token, Phone Number, and your test emergency contact number.

// turbo
## 3. Start the Development Server
Start the Next.js App Router frontend server locally:
```bash
npm run dev
```

## 4. Access the Application
Open your browser and navigate to `http://localhost:3000`. 
By default, the dashboard will use Mock Data. You can navigate to the **Settings** page within the app to switch to Live ESP32 Mode and configure the IP of your ESP32 shoe device.
