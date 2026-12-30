# Water Buddy personalization update

This update adds:
- Editable user name.
- Uploadable JPG, PNG, and WebP avatar (up to 10 MB).
- Local persistence in Electron's userData folder.
- Settings window accessible from the system tray or Ctrl+Shift+,.
- Existing reminder timing and built-in animation flow retained.

## Apply this update

1. Back up your current project folder.
2. Copy the files in this update into your existing project, replacing files with the same names.
3. Copy `assets/tray.png` into your existing `assets` folder. Do NOT delete your existing character images.
4. Keep all your existing assets:
   - idle1.png, idle2.png, idle3.png
   - walk_right1.png through walk_right4.png
   - walk_left1.png through walk_left4.png
   - reminder.png, happy.png, sad.png
5. In the project terminal run:
   npm install
6. Test in development:
   npm start

## Settings access

- Right-click the Water Buddy tray icon and select "Open Water Buddy Settings".
- Or press Ctrl+Shift+,.
- When the reminder UI is visible, use the gear button.

## Build installer

After testing:
   npm run build

The Windows installer will be created in `dist`.

## Notes

- Uploaded avatars are resized to fit within 320 x 320 pixels and saved locally.
- Uploaded avatars are static. The original included Water Buddy sprite retains its existing walk/happy/sad animations.
- The user name and avatar are stored per Windows user under Electron's app data folder.
- Automatic updating is not configured in this update; it needs your GitHub repository URL and a published release feed.
