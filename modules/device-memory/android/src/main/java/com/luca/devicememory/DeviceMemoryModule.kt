package com.luca.devicememory

import android.app.ActivityManager
import android.content.Context
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

private const val MINIMUM_MEMORY_BYTES = 1_600_000_000L

class DeviceMemoryModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("DeviceMemory")

    Function("isLow") {
      val manager = appContext.reactContext?.getSystemService(Context.ACTIVITY_SERVICE) as? ActivityManager
      val memory = ActivityManager.MemoryInfo()
      manager?.getMemoryInfo(memory)
      manager != null && (manager.isLowRamDevice || memory.totalMem < MINIMUM_MEMORY_BYTES)
    }
  }
}
