import type { AppSettings } from "@/types/shoe";

export const DEFAULT_EMERGENCY_CONTACT = "+919628032027";

export const DEFAULT_SETTINGS: AppSettings = {
  espIp: "",
  obstacleThreshold: 100,
  tempThreshold: 37.5,
  heartSpikeThreshold: 120,
  soundEnabled: true,
  emergencyContact: DEFAULT_EMERGENCY_CONTACT,
  stepGoal: 10000,
  strideLength: 0.78,
  weightKg: 65,
  notificationsEnabled: false,
};
