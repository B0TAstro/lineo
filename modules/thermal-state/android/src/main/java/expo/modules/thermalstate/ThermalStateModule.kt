package expo.modules.thermalstate

import android.content.Context
import android.os.Build
import android.os.PowerManager
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class ThermalStateModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("ThermalState")

    // PowerManager's thermal status (Android 10+), on iOS's four levels. Older phones say nothing
    Function("level") {
      val context = appContext.reactContext ?: return@Function "nominal"
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return@Function "nominal"
      val power = context.getSystemService(Context.POWER_SERVICE) as? PowerManager
        ?: return@Function "nominal"
      when (power.currentThermalStatus) {
        PowerManager.THERMAL_STATUS_NONE -> "nominal"
        PowerManager.THERMAL_STATUS_LIGHT, PowerManager.THERMAL_STATUS_MODERATE -> "fair"
        PowerManager.THERMAL_STATUS_SEVERE -> "serious"
        else -> "critical"
      }
    }
  }
}
