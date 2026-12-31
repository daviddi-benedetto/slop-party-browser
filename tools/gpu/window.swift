// A bare window with Safari's own engine, for measuring (Safari itself freezes tabs nobody looks at).   swiftc -O tools/gpu/window.swift -o .swarm/gpu/window   then: window URL front
import AppKit
import WebKit
final class Host: NSObject, NSApplicationDelegate, WKNavigationDelegate {
  var window: NSWindow!, view: WKWebView!, stay: NSObjectProtocol?
  func applicationDidFinishLaunching(_ n: Notification) {
    stay = ProcessInfo.processInfo.beginActivity(options: [.userInitiated, .latencyCritical, .idleDisplaySleepDisabled], reason: "speed test")
    let c = WKWebViewConfiguration(); c.websiteDataStore = .nonPersistent(); c.preferences.inactiveSchedulingPolicy = .none
    let s = NSScreen.main!.frame, front = CommandLine.arguments.contains("front")
    window = NSWindow(contentRect: s, styleMask: [.borderless], backing: .buffered, defer: false)
    view = WKWebView(frame: s, configuration: c); view.navigationDelegate = self
    let occl = NSSelectorFromString("_setWindowOcclusionDetectionEnabled:")
    if view.responds(to: occl) { typealias F = @convention(c) (AnyObject, Selector, Bool) -> Void
      unsafeBitCast(view.method(for: occl), to: F.self)(view, occl, false) } else { print("no occlusion switch") }
    window.contentView = view; window.ignoresMouseEvents = true
    if front { window.orderFrontRegardless() } else { window.orderBack(nil) }
    if front { NSApp.setActivationPolicy(.regular); NSApp.activate(ignoringOtherApps: true) }
    Timer.scheduledTimer(withTimeInterval: 0.15, repeats: true) { _ in
      let t = CGEventSource.secondsSinceLastEventType(.combinedSessionState, eventType: CGEventType(rawValue: ~0)!)
      if front && t < 0.4 { print("somebody is here"); fflush(stdout); exit(4) } }
    view.load(URLRequest(url: URL(string: CommandLine.arguments[1])!)); print("open"); fflush(stdout)
  }
  func webViewWebContentProcessDidTerminate(_ w: WKWebView) { print("page process ended"); fflush(stdout); exit(3) }
}
let app = NSApplication.shared, host = Host(); app.setActivationPolicy(.accessory); app.delegate = host; app.run()
