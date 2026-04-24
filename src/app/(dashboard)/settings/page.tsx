"use client";

import { useState, useEffect } from "react";
import {
  Bell,
  Check,
  CheckCircle,
  Footprints,
  HeartPulse,
  Loader2,
  MessageSquare,
  Phone,
  RotateCcw,
  Ruler,
  Save,
  Settings as SettingsIcon,
  TestTube,
  Thermometer,
  Volume2,
  Weight,
  Wifi,
  XCircle,
} from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { useAlerts } from "@/hooks/useAlerts";
import { DEFAULT_EMERGENCY_CONTACT, DEFAULT_SETTINGS } from "@/lib/defaults";
import { useSettings } from "@/hooks/useSettings";

type ConnectionStatus = "idle" | "testing" | "success" | "error";

// Hydration-safe initial state loading will happen in useEffect

function SettingsSection({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="panel-surface px-6 py-5">
      <div className="pb-4">
        <h2 className="text-xl font-semibold text-foreground">{title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      {children}
    </section>
  );
}

function SettingRow({
  icon,
  label,
  description,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 py-5 lg:flex-row lg:items-start lg:justify-between">
      <div className="flex max-w-xl items-start gap-3">
        <div className="mt-0.5 flex size-10 items-center justify-center rounded-2xl bg-secondary text-primary">
          {icon}
        </div>
        <div>
          <p className="text-sm font-semibold text-foreground">{label}</p>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">
            {description}
          </p>
        </div>
      </div>
      <div className="lg:min-w-[280px]">{children}</div>
    </div>
  );
}

export default function SettingsPage() {
  const { settings, updateSettings, resetSettings } = useSettings();
  const { addAlert } = useAlerts();
  const [localSettings, setLocalSettings] = useState(settings);
  const [saved, setSaved] = useState(false);
  const [dataMode, setDataMode] = useState("mock");

  useEffect(() => {
    setDataMode(localStorage.getItem("data_mode") ?? "mock");
  }, []);
  const [connectionStatus, setConnectionStatus] =
    useState<ConnectionStatus>("idle");
  const [connectionError, setConnectionError] = useState("");
  const [smsSending, setSmsSending] = useState(false);

  const handleSave = () => {
    updateSettings(localSettings);
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  };

  const handleReset = () => {
    resetSettings();
    setLocalSettings(DEFAULT_SETTINGS);
    setSaved(false);
    setConnectionStatus("idle");
    setConnectionError("");
  };

  const handleTestConnection = async () => {
    if (!localSettings.espIp) {
      setConnectionStatus("error");
      setConnectionError("Enter an ESP32 IP address first.");
      return;
    }

    setConnectionStatus("testing");
    setConnectionError("");

    try {
      const response = await fetch(`/api/esp?ip=${encodeURIComponent(localSettings.espIp)}`, {
        signal: AbortSignal.timeout(4000),
      });

      if (!response.ok) {
        const errPayload = await response.json().catch(() => ({}));
        throw new Error(errPayload.error || `HTTP ${response.status}`);
      }

      await response.json();
      setConnectionStatus("success");
    } catch (error) {
      setConnectionStatus("error");
      setConnectionError(
        error instanceof Error ? error.message : "Connection failed",
      );
    }
  };

  const handleRequestNotificationPermission = async () => {
    if (typeof Notification === "undefined") {
      alert("Browser notifications are not supported in this browser.");
      return;
    }

    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      setLocalSettings((current) => ({
        ...current,
        notificationsEnabled: true,
      }));
      new Notification("Smart Shoe", {
        body: "Notifications enabled successfully.",
        icon: "/favicon.ico",
      });
    } else {
      alert("Notification permission was denied.");
    }
  };

  const handleTestAlert = () => {
    addAlert("fall", "Test fall detected!", "danger");
    const recipient =
      localSettings.emergencyContact.trim() || DEFAULT_EMERGENCY_CONTACT;

    fetch("/api/sms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: "TEST ALERT: Fall Detected (test)",
        severity: "danger",
        alertType: "Test Fall Alert",
        to: recipient,
      }),
    }).catch(() => undefined);
  };

  const handleTestSms = async () => {
    setSmsSending(true);
    const recipient =
      localSettings.emergencyContact.trim() || DEFAULT_EMERGENCY_CONTACT;

    try {
      const response = await fetch("/api/sms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: "TEST ALERT from Smart IoT Shoe",
          severity: "danger",
          alertType: "Test SMS",
          to: recipient,
        }),
      });

      const result = await response.json();
      if (result.success) {
        alert("Test SMS sent successfully.");
      } else {
        alert(`Failed to send test SMS: ${result.error || "Unknown error"}`);
      }
    } catch {
      alert("Error sending test SMS.");
    } finally {
      setSmsSending(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <PageHeader
        eyebrow="Device controls"
        title="Settings"
        description="Configure connectivity, thresholds, notifications, and activity assumptions while preserving the current browser-based storage model."
        icon={<SettingsIcon className="size-5" />}
        action={
          <>
            <Button
              variant="outline"
              onClick={handleReset}
              className="gap-2 rounded-full px-4"
            >
              <RotateCcw className="size-4" />
              Reset defaults
            </Button>
            <Button onClick={handleSave} className="gap-2 rounded-full px-4">
              {saved ? <Check className="size-4" /> : <Save className="size-4" />}
              {saved ? "Saved" : "Save settings"}
            </Button>
          </>
        }
      />

      <SettingsSection
        title="Connection and mode"
        description="Choose the telemetry source and verify the device endpoint without changing the public route structure."
      >
        <SettingRow
          icon={<Wifi className="size-4" />}
          label="Data mode"
          description="Mock mode simulates sensor data. Live mode polls the ESP32 `/data` endpoint directly from the browser."
        >
          <div className="flex items-center justify-between rounded-3xl border border-border/70 bg-secondary/60 px-4 py-3">
            <span
              className={dataMode === "mock" ? "font-semibold text-foreground" : "text-muted-foreground"}
            >
              Mock
            </span>
            <Switch
              checked={dataMode === "live"}
              onCheckedChange={(checked) => {
                const mode = checked ? "live" : "mock";
                setDataMode(mode);
                localStorage.setItem("data_mode", mode);
              }}
            />
            <span
              className={dataMode === "live" ? "font-semibold text-foreground" : "text-muted-foreground"}
            >
              Live
            </span>
          </div>
        </SettingRow>

        <Separator className="bg-border/70" />

        <SettingRow
          icon={<Wifi className="size-4" />}
          label="ESP32 IP address"
          description="Used only in live mode. The raw `esp32_ip` key is also updated to preserve the existing fetch fallback."
        >
          <Input
            value={localSettings.espIp}
            onChange={(event) => {
              const nextIp = event.target.value;
              setLocalSettings((current) => ({ ...current, espIp: nextIp }));
              localStorage.setItem("esp32_ip", nextIp);
            }}
            placeholder="192.168.1.100"
            className="h-11 rounded-2xl border-border/70 bg-white/70 px-4 font-mono"
          />
        </SettingRow>

        <Separator className="bg-border/70" />

        <div className="flex flex-col gap-4 py-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-semibold text-foreground">
              Connection test
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Confirms the endpoint responds with JSON before you rely on live mode.
            </p>
          </div>
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
            <Button
              onClick={handleTestConnection}
              disabled={connectionStatus === "testing"}
              className="gap-2 rounded-full px-4"
            >
              {connectionStatus === "testing" ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Testing
                </>
              ) : (
                <>
                  <Wifi className="size-4" />
                  Test connection
                </>
              )}
            </Button>
            {connectionStatus === "success" ? (
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-sm font-medium text-emerald-700">
                <CheckCircle className="size-4" />
                Connected
              </div>
            ) : null}
            {connectionStatus === "error" ? (
              <div className="inline-flex items-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 text-sm font-medium text-rose-700">
                <XCircle className="size-4" />
                {connectionError}
              </div>
            ) : null}
          </div>
        </div>
      </SettingsSection>

      <SettingsSection
        title="Safety thresholds"
        description="These values drive warnings, danger states, and vibration/SMS escalation without changing alert types or storage keys."
      >
        <SettingRow
          icon={<Ruler className="size-4" />}
          label="Obstacle alert threshold"
          description="Distance in centimeters below which an obstacle warning is triggered."
        >
          <div className="space-y-3 rounded-3xl border border-border/70 bg-secondary/60 p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-2xl font-semibold text-foreground">
                {localSettings.obstacleThreshold}
              </span>
              <span className="text-sm text-muted-foreground">cm</span>
            </div>
            <Slider
              value={[localSettings.obstacleThreshold]}
              onValueChange={(value) =>
                setLocalSettings((current) => ({
                  ...current,
                  obstacleThreshold: Array.isArray(value) ? value[0] : value,
                }))
              }
              min={10}
              max={200}
              step={5}
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>10 cm</span>
              <span>200 cm</span>
            </div>
          </div>
        </SettingRow>

        <Separator className="bg-border/70" />

        <SettingRow
          icon={<Thermometer className="size-4" />}
          label="Temperature alert threshold"
          description="Body temperature in Celsius above which the app logs a danger alert."
        >
          <div className="space-y-3 rounded-3xl border border-border/70 bg-secondary/60 p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-2xl font-semibold text-foreground">
                {localSettings.tempThreshold.toFixed(1)}
              </span>
              <span className="text-sm text-muted-foreground">°C</span>
            </div>
            <Slider
              value={[localSettings.tempThreshold * 10]}
              onValueChange={(value) =>
                setLocalSettings((current) => ({
                  ...current,
                  tempThreshold:
                    (Array.isArray(value) ? value[0] : value) / 10,
                }))
              }
              min={360}
              max={400}
              step={1}
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>36.0 °C</span>
              <span>40.0 °C</span>
            </div>
          </div>
        </SettingRow>

        <Separator className="bg-border/70" />

        <SettingRow
          icon={<HeartPulse className="size-4" />}
          label="Heart spike threshold"
          description="BPM threshold for highlighting unusually high heart rates."
        >
          <div className="space-y-3 rounded-3xl border border-border/70 bg-secondary/60 p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-2xl font-semibold text-foreground">
                {localSettings.heartSpikeThreshold}
              </span>
              <span className="text-sm text-muted-foreground">bpm</span>
            </div>
            <Slider
              value={[localSettings.heartSpikeThreshold]}
              onValueChange={(value) =>
                setLocalSettings((current) => ({
                  ...current,
                  heartSpikeThreshold: Array.isArray(value) ? value[0] : value,
                }))
              }
              min={50}
              max={200}
              step={1}
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>50 bpm</span>
              <span>200 bpm</span>
            </div>
          </div>
        </SettingRow>

        <Separator className="bg-border/70" />

        <SettingRow
          icon={<Volume2 className="size-4" />}
          label="Alert sounds"
          description="Plays a short browser audio cue for danger events when enabled."
        >
          <div className="flex items-center justify-between rounded-3xl border border-border/70 bg-secondary/60 px-4 py-3">
            <span className="text-sm font-medium text-foreground">
              {localSettings.soundEnabled ? "Enabled" : "Muted"}
            </span>
            <Switch
              checked={localSettings.soundEnabled}
              onCheckedChange={(checked) =>
                setLocalSettings((current) => ({
                  ...current,
                  soundEnabled: checked,
                }))
              }
            />
          </div>
        </SettingRow>
      </SettingsSection>

      <SettingsSection
        title="Wearer profile"
        description="These inputs support progress, distance, and calorie estimates while leaving the current step and localStorage logic intact."
      >
        <SettingRow
          icon={<Footprints className="size-4" />}
          label="Daily step goal"
          description="Target number of steps for progress indicators and the activity chart guide."
        >
          <div className="space-y-3 rounded-3xl border border-border/70 bg-secondary/60 p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-2xl font-semibold text-foreground">
                {localSettings.stepGoal.toLocaleString()}
              </span>
              <span className="text-sm text-muted-foreground">steps</span>
            </div>
            <Slider
              value={[localSettings.stepGoal]}
              onValueChange={(value) =>
                setLocalSettings((current) => ({
                  ...current,
                  stepGoal: Array.isArray(value) ? value[0] : value,
                }))
              }
              min={1000}
              max={20000}
              step={500}
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>1,000</span>
              <span>20,000</span>
            </div>
          </div>
        </SettingRow>

        <Separator className="bg-border/70" />

        <SettingRow
          icon={<Weight className="size-4" />}
          label="Weight"
          description="Used to estimate calorie burn from steps."
        >
          <div className="flex items-center gap-3 rounded-3xl border border-border/70 bg-secondary/60 p-4">
            <Input
              type="number"
              value={localSettings.weightKg}
              onChange={(event) =>
                setLocalSettings((current) => ({
                  ...current,
                  weightKg: parseFloat(event.target.value) || 65,
                }))
              }
              min={30}
              max={200}
              className="h-11 w-28 rounded-2xl border-border/70 bg-white/70 px-4 font-mono"
            />
            <span className="text-sm text-muted-foreground">kg</span>
          </div>
        </SettingRow>

        <Separator className="bg-border/70" />

        <SettingRow
          icon={<Ruler className="size-4" />}
          label="Stride length"
          description="Average distance per step used to estimate walking distance."
        >
          <div className="flex items-center gap-3 rounded-3xl border border-border/70 bg-secondary/60 p-4">
            <Input
              type="number"
              value={localSettings.strideLength}
              onChange={(event) =>
                setLocalSettings((current) => ({
                  ...current,
                  strideLength: parseFloat(event.target.value) || 0.78,
                }))
              }
              min={0.3}
              max={1.5}
              step={0.01}
              className="h-11 w-28 rounded-2xl border-border/70 bg-white/70 px-4 font-mono"
            />
            <span className="text-sm text-muted-foreground">m</span>
          </div>
        </SettingRow>
      </SettingsSection>

      <SettingsSection
        title="Notifications and testing"
        description="Keep the current browser notification and SMS testing flows, but present them in a cleaner operational section."
      >
        <SettingRow
          icon={<Bell className="size-4" />}
          label="Browser notifications"
          description="Local notification preference stored alongside other settings."
        >
          <div className="space-y-3 rounded-3xl border border-border/70 bg-secondary/60 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-foreground">
                {localSettings.notificationsEnabled ? "Enabled" : "Disabled"}
              </span>
              <Switch
                checked={localSettings.notificationsEnabled}
                onCheckedChange={(checked) =>
                  setLocalSettings((current) => ({
                    ...current,
                    notificationsEnabled: checked,
                  }))
                }
              />
            </div>
            <Button
              variant="outline"
              size="lg"
              onClick={handleRequestNotificationPermission}
              className="w-full rounded-full"
            >
              Request permission
            </Button>
          </div>
        </SettingRow>

        <Separator className="bg-border/70" />

        <SettingRow
          icon={<Phone className="size-4" />}
          label="Emergency contact"
          description={`Phone number used for danger-level SMS alerts. Blank values use ${DEFAULT_EMERGENCY_CONTACT}.`}
        >
          <Input
            value={localSettings.emergencyContact}
            onChange={(event) =>
              setLocalSettings((current) => ({
                ...current,
                emergencyContact: event.target.value,
              }))
            }
            placeholder={DEFAULT_EMERGENCY_CONTACT}
            className="h-11 rounded-2xl border-border/70 bg-white/70 px-4 font-mono"
          />
        </SettingRow>

        <Separator className="bg-border/70" />

        <SettingRow
          icon={<MessageSquare className="size-4" />}
          label="Test SMS alert"
          description="Sends a one-off danger SMS using the existing `/api/sms` route handler."
        >
          <Button
            onClick={handleTestSms}
            disabled={smsSending}
            variant="outline"
            className="w-full gap-2 rounded-full"
          >
            {smsSending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Sending
              </>
            ) : (
              <>
                <MessageSquare className="size-4" />
                Send test SMS
              </>
            )}
          </Button>
        </SettingRow>

        <Separator className="bg-border/70" />

        <SettingRow
          icon={<TestTube className="size-4" />}
          label="Trigger test alert"
          description="Creates a local fall alert and optionally forwards a danger SMS."
        >
          <Button
            onClick={handleTestAlert}
            variant="outline"
            className="w-full gap-2 rounded-full"
          >
            <TestTube className="size-4" />
            Trigger alert
          </Button>
        </SettingRow>
      </SettingsSection>
    </div>
  );
}
