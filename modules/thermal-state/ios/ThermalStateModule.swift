import ExpoModulesCore
import Foundation

public final class ThermalStateModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ThermalState")

    Function("level") { () -> String in
      switch ProcessInfo.processInfo.thermalState {
      case .nominal: return "nominal"
      case .fair: return "fair"
      case .serious: return "serious"
      case .critical: return "critical"
      @unknown default: return "nominal"
      }
    }
  }
}
