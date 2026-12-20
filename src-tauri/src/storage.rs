use std::fs;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

fn data_file(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir.join("crimson-data.json"))
}

#[tauri::command]
pub fn load_data(app: AppHandle) -> Result<Option<String>, String> {
    let path = data_file(&app)?;
    if !path.exists() {
        return Ok(None);
    }
    let contents = fs::read_to_string(path).map_err(|e| e.to_string())?;
    Ok(Some(contents))
}

#[tauri::command]
pub fn save_data(app: AppHandle, json: String) -> Result<(), String> {
    let path = data_file(&app)?;
    let tmp = path.with_extension("json.tmp");
    fs::write(&tmp, json).map_err(|e| e.to_string())?;
    fs::rename(&tmp, &path).map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn export_backup(path: String, json: String) -> Result<(), String> {
    fs::write(path, json).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn import_backup(path: String) -> Result<String, String> {
    fs::read_to_string(path).map_err(|e| e.to_string())
}
