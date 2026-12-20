mod storage;

#[cfg(desktop)]
use tauri_plugin_window_state::StateFlags;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init());

    #[cfg(desktop)]
    let builder = builder.plugin(
        tauri_plugin_window_state::Builder::default()
            .with_state_flags(
                StateFlags::SIZE | StateFlags::POSITION | StateFlags::MAXIMIZED | StateFlags::FULLSCREEN,
            )
            .build(),
    );

    builder
        .invoke_handler(tauri::generate_handler![
            storage::load_data,
            storage::save_data,
            storage::export_backup,
            storage::import_backup,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Crimson");
}
