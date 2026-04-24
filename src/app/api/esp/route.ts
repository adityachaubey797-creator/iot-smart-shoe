import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const ip = searchParams.get("ip");

  if (!ip) {
    return NextResponse.json({ error: "No IP address provided" }, { status: 400 });
  }

  let targetUrl = "";
  try {
    const rawUrl = ip.startsWith("http") ? ip : `http://${ip}`;
    const parsed = new URL(rawUrl);
    
    // Automatically append /data if the user only supplied a root IP Address
    if (parsed.pathname === "/") {
      parsed.pathname = "/data";
    }
    targetUrl = parsed.toString();
  } catch (e) {
    return NextResponse.json({ error: "Invalid IP or URL format" }, { status: 400 });
  }

  try {
    const res = await fetch(targetUrl, {
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: `ESP32 returned HTTP ${res.status}` },
        { status: res.status }
      );
    }

    const payload = await res.json();
    return NextResponse.json(payload, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "no-cache, no-store, max-age=0, must-revalidate",
      },
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Proxy fetch failed";
    console.error("ESP32 Proxy Error:", msg, "Target:", targetUrl);
    return NextResponse.json({ error: msg }, { status: 504 });
  }
}
