/// Planet.Earth desktop app — Tauri v2 native shell.
///
/// The web UI (Next.js on localhost:3000) renders inside the system WebView.
/// The Bun+Hono server (localhost:3001) handles API calls and DOT chat.
///
/// This Rust side is intentionally minimal for v1 — the heavy lifting
/// happens in the web layer and the Bun server.

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .run(tauri::generate_context!())
        .expect("error while running Planet");
}
