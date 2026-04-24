import { NextResponse } from "next/server";
import twilio from "twilio";
import { DEFAULT_EMERGENCY_CONTACT } from "@/lib/defaults";

// Basic in-memory rate limiting to avoid duplicate SMS
const recentAlerts = new Map<string, number>();

function toNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }

  return undefined;
}

function toBooleanText(value: unknown): string | undefined {
  if (typeof value === "boolean") {
    return value ? "yes" : "no";
  }

  return undefined;
}

function formatLocation(location: unknown): string | undefined {
  if (!location || typeof location !== "object") {
    return undefined;
  }

  const record = location as Record<string, unknown>;
  const lat = toNumber(record.lat);
  const lng = toNumber(record.lng);

  if (lat === undefined || lng === undefined) {
    return undefined;
  }

  return `Location: ${lat.toFixed(5)},${lng.toFixed(5)} https://maps.google.com/?q=${lat},${lng}`;
}

function formatReadings(readings: unknown): string | undefined {
  if (!readings || typeof readings !== "object") {
    return undefined;
  }

  const record = readings as Record<string, unknown>;
  const parts: string[] = [];
  const bodyTemp = toNumber(record.bodyTemp);
  const roomTemp = toNumber(record.roomTemp);
  const humidity = toNumber(record.humidity);
  const heart = toNumber(record.heart);
  const distance = toNumber(record.distance);
  const ax = toNumber(record.ax);
  const ay = toNumber(record.ay);
  const az = toNumber(record.az);
  const totalG = toNumber(record.totalG);
  const uptime = toNumber(record.uptime);
  const fall = toBooleanText(record.fall);
  const motor = toBooleanText(record.motor);

  if (bodyTemp !== undefined) parts.push(`Body ${bodyTemp.toFixed(1)}C`);
  if (roomTemp !== undefined) parts.push(`Room ${roomTemp.toFixed(1)}C`);
  if (humidity !== undefined) parts.push(`Hum ${humidity.toFixed(0)}%`);
  if (heart !== undefined) parts.push(`Heart ${Math.round(heart)}`);
  if (typeof record.heartStatus === "string") {
    parts.push(`HeartStatus ${record.heartStatus}`);
  }
  if (distance !== undefined) parts.push(`Dist ${distance.toFixed(0)}cm`);
  if (fall !== undefined) parts.push(`Fall ${fall}`);
  if (motor !== undefined) parts.push(`Motor ${motor}`);
  if (typeof record.motorReason === "string") {
    parts.push(`MotorReason ${record.motorReason}`);
  }
  if (ax !== undefined && ay !== undefined && az !== undefined) {
    parts.push(`Accel ${ax.toFixed(2)}/${ay.toFixed(2)}/${az.toFixed(2)}g`);
  }
  if (totalG !== undefined) parts.push(`G ${totalG.toFixed(2)}`);
  if (uptime !== undefined) parts.push(`Uptime ${Math.round(uptime)}s`);

  return parts.length > 0 ? `Values: ${parts.join(", ")}` : undefined;
}

function getTwilioConfig() {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_PHONE_NUMBER;

  if (!accountSid || !authToken || !from) {
    throw new Error("Missing Twilio environment variables");
  }

  return { client: twilio(accountSid, authToken), from };
}

export async function POST(req: Request) {
  try {
    const { message, severity, to, location, alertType, readings } =
      await req.json();
    const messageText = typeof message === "string" ? message.trim() : "";
    const recipient =
      typeof to === "string" && to.trim()
        ? to.trim()
        : DEFAULT_EMERGENCY_CONTACT;

    if (!messageText) {
      return NextResponse.json(
        { error: "Missing message" },
        { status: 400 },
      );
    }

    const alertTypeText = typeof alertType === "string" && alertType.trim() ? alertType.trim() : "Danger";

    // Only SMS for specific critical danger alerts, plus manual testing buttons
    const allowedAlerts = [
      "Fall Detected", 
      "High Temperature", 
      "Heart Rate Spike", 
      "Test SMS", 
      "Test Fall Alert"
    ];

    if (severity !== "danger" || !allowedAlerts.includes(alertTypeText)) {
      console.log(`Skipping SMS: Alert ${alertTypeText} is not in allowed list or not danger.`);
      return NextResponse.json({ success: true, skipped: true, reason: "Rule restricted" });
    }

    // De-dupe identical messages within 60 seconds
    const now = Date.now();
    const dedupeKey = `${recipient}:${alertTypeText}:${messageText}`;
    const lastSent = recentAlerts.get(dedupeKey) || 0;
    if (now - lastSent < 60000) {
      return NextResponse.json({ success: true, throttled: true });
    }

    const body = [
      "SMART SHOE ALERT",
      `Type: ${alertTypeText}`,
      `Details: ${messageText}`,
      formatLocation(location),
      formatReadings(readings),
    ]
      .filter(Boolean)
      .join(". ");

    const { client, from } = getTwilioConfig();
    await client.messages.create({
      body,
      from,
      to: recipient,
    });

    recentAlerts.set(dedupeKey, now);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("SMS sending failed:", error);
    return NextResponse.json({ error: "Failed to send SMS" }, { status: 500 });
  }
}
