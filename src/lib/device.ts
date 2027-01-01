import { requireOptionalNativeModule } from "expo";

export const isWeakDevice = requireOptionalNativeModule<{ isLow: () => boolean }>("DeviceMemory")?.isLow() ?? false;
