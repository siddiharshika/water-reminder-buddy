
const {
  contextBridge,
  ipcRenderer
} = require('electron');

contextBridge.exposeInMainWorld('waterBuddy', {
  chooseAvatar: () =>
  ipcRenderer.invoke('avatar:choose'),
  drank: () => ipcRenderer.send('water:drank'),
  snooze: () => ipcRenderer.send('water:snooze'),

  openSettings: () => ipcRenderer.send('settings:open'),

  getProfile: () => ipcRenderer.invoke('profile:get'),

  saveName: (name) =>
    ipcRenderer.invoke('profile:save-name', name),

  saveAvatar: (imageData) =>
    ipcRenderer.invoke('profile:save-avatar', imageData),

  resetAvatar: () =>
    ipcRenderer.invoke('profile:reset-avatar'),

  getReminderInterval: () =>
    ipcRenderer.invoke('settings:get-reminder-interval'),

  saveReminderInterval: (minutes) =>
    ipcRenderer.invoke('settings:save-reminder-interval', minutes),
  getSnoozeDuration: () =>
  ipcRenderer.invoke('settings:get-snooze-duration'),

saveSnoozeDuration: (minutes) =>
  ipcRenderer.invoke('settings:save-snooze-duration', minutes),

  onProfileUpdated: (callback) => {
    ipcRenderer.on('profile:updated', (_event, profile) => callback(profile));
  },

  onHide: (callback) => {
    ipcRenderer.on('buddy:hide-ui', () => callback());
  },

  onShow: (callback) => {
    ipcRenderer.on('reminder:show', () => callback());
  },

  onAnimation: (callback) => {
    ipcRenderer.on('buddy:animation', (_event, name) => callback(name));
  }
});
