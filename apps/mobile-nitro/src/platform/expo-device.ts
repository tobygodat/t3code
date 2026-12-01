import { device } from "./host";

export enum DeviceType {
  UNKNOWN = 0,
  PHONE = 1,
  TABLET = 2,
  DESKTOP = 3,
  TV = 4,
}

export const modelName: string | null = device.modelName;
export const osVersion: string | null = device.osVersion;
export const deviceType: DeviceType | null = device.isTablet ? DeviceType.TABLET : DeviceType.PHONE;
