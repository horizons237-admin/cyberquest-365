import SwiftUI

@main
struct CyberQuest365App: App {
    @AppStorage("cq365_theme_mode") private var themeModeRaw: String = ThemeMode.system.rawValue
    @AppStorage("cq365_app_locale") private var appLocaleRaw: String = AppLocale.system.rawValue

    private var themeMode: ThemeMode {
        ThemeMode(rawValue: themeModeRaw) ?? .system
    }

    private var appLocale: AppLocale {
        AppLocale(rawValue: appLocaleRaw) ?? .system
    }

    var body: some Scene {
        WindowGroup {
            RootView()
                .preferredColorScheme(themeMode.colorScheme)
                .modifier(LocaleOverrideModifier(locale: appLocale.locale))
        }
    }
}

private struct LocaleOverrideModifier: ViewModifier {
    let locale: Locale?

    func body(content: Content) -> some View {
        if let locale {
            content.environment(\.locale, locale)
        } else {
            content
        }
    }
}
