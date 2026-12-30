const {
  app,
  BrowserWindow,
  ipcMain,
  screen,
  dialog,
  nativeImage,
  Menu,
  Tray,
  globalShortcut
} = require('electron');

const path = require('path');
const fs = require('fs');

// Prevent Electron GPU/cache permission errors
app.commandLine.appendSwitch('disable-gpu');
app.commandLine.appendSwitch('disable-gpu-shader-disk-cache');

// =====================================================
// SINGLE INSTANCE
// =====================================================

const gotTheLock =
  app.requestSingleInstanceLock();

if (!gotTheLock) {

  app.quit();

} else {

app.on('second-instance', () => {

  // If Settings is already open, focus it.
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.show();
    settingsWindow.focus();
    return;
  }

  // Otherwise, do not open Settings automatically.
  if (win && !win.isDestroyed()) {
    if (win.isVisible()) {
      win.focus();
    }
  }

});
}


// =====================================================
// WINDOW
// =====================================================

let win = null;
let settingsWindow = null;
let restoreBuddyAfterSettings = false;
let tray = null;

const DEFAULT_PROFILE = {
  name: 'there',
  avatarDataUrl: null,
  reminderIntervalMinutes: 30,
  snoozeDurationMinutes: 10
};
function getProfileFile() {
  return path.join(app.getPath('userData'), 'profile.json');
}

function readProfile() {
  try {
    const file = getProfileFile();
    if (!fs.existsSync(file)) return { ...DEFAULT_PROFILE };

    const saved = JSON.parse(fs.readFileSync(file, 'utf8'));

    const allowedIntervals = [15, 30, 45, 60, 90, 120];

    return {
      name: typeof saved.name === 'string' && saved.name.trim()
        ? saved.name.trim().slice(0, 30)
        : DEFAULT_PROFILE.name,

      avatarDataUrl: typeof saved.avatarDataUrl === 'string'
        ? saved.avatarDataUrl
        : null,

      reminderIntervalMinutes:
  allowedIntervals.includes(saved.reminderIntervalMinutes)
    ? saved.reminderIntervalMinutes
    : DEFAULT_PROFILE.reminderIntervalMinutes,

snoozeDurationMinutes:
  [5, 10, 15, 20, 30].includes(saved.snoozeDurationMinutes)
    ? saved.snoozeDurationMinutes
    : DEFAULT_PROFILE.snoozeDurationMinutes
    };
  } catch (error) {
    console.error('Could not read Water Buddy profile:', error);
    return { ...DEFAULT_PROFILE };
  }
}

function writeProfile(profile) {
  const file = getProfileFile();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(profile, null, 2), 'utf8');
}

function sendProfileToBuddy() {
  if (win && !win.isDestroyed() && win.webContents) {
    win.webContents.send('profile:updated', readProfile());
  }
}

function openSettingsWindow() {

  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.show();
    settingsWindow.focus();
    return;
  }

  // Remember whether the desktop buddy was visible.
  restoreBuddyAfterSettings =
    win && !win.isDestroyed() && win.isVisible();

  // Hide desktop buddy while settings are open.
  if (win && !win.isDestroyed()) {
    win.hide();
  }

  settingsWindow = new BrowserWindow({
    width: 620,
    height: 650,
    minWidth: 560,
    minHeight: 580,
    title: 'Water Buddy Settings',
    resizable: true,
    autoHideMenuBar: true,
    backgroundColor: '#f5f7fb',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  settingsWindow.loadFile(
    path.join(__dirname, 'settings.html')
  );

  settingsWindow.on('closed', () => {

    settingsWindow = null;

    if (
      restoreBuddyAfterSettings &&
      win &&
      !win.isDestroyed()
) {
  const position = getPositions();

  setWindowPosition(
    position.leftTarget,
    position.y
  );

  win.show();
}
    restoreBuddyAfterSettings = false;

  });
}
ipcMain.on('settings:open', () => {
  openSettingsWindow();
});

function createTray() {
  if (tray) return;

  const trayIconPath = path.join(__dirname, 'assets', 'tray.png');
  const icon = fs.existsSync(trayIconPath)
    ? nativeImage.createFromPath(trayIconPath)
    : nativeImage.createEmpty();

  tray = new Tray(icon);
  tray.setToolTip('Water Buddy');

  const menu = Menu.buildFromTemplate([
    { label: 'Open Water Buddy Settings', click: openSettingsWindow },
    { type: 'separator' },
    { label: 'Quit Water Buddy', click: () => app.quit() }
  ]);

  tray.setContextMenu(menu);
  tray.on('double-click', openSettingsWindow);
}


// =====================================================
// TIMERS
// =====================================================

let reminderTimer = null;
let snoozeTimer = null;
let moveTimer = null;
let actionTimer = null;


// Prevent multiple YES/SNOOZE actions
let actionInProgress = false;


// =====================================================
// WATER BUDDY TIMING
// =====================================================

// =================================
// WATER BUDDY TEST MODE
// =================================

const TEST_MODE = false;

function getReminderIntervalMs() {
  if (TEST_MODE) {
    return 20 * 1000;
  }

  return readProfile().reminderIntervalMinutes * 60 * 1000;
}
function getSnoozeDurationMs() {
  if (TEST_MODE) {
    return 10 * 1000;
  }

  return readProfile().snoozeDurationMinutes * 60 * 1000;
}
// Final production mode

// =====================================================
// WINDOW SIZE

// =====================================================

const WINDOW_WIDTH = 560;
const WINDOW_HEIGHT = 230;

const LEFT_GAP = 12;
const BOTTOM_GAP = 6;


// =====================================================
// MOVEMENT
// =====================================================

const ENTRANCE_DURATION = 900;

// Faster exit
const EXIT_DURATION = 2200;


// =====================================================
// SCREEN POSITIONS
// =====================================================

function getPositions() {

  const area =
    screen
      .getPrimaryDisplay()
      .workArea;


  const areaX =
    Number(area.x);

  const areaY =
    Number(area.y);

  const areaWidth =
    Number(area.width);

  const areaHeight =
    Number(area.height);


  const y =
    areaY +
    areaHeight -
    WINDOW_HEIGHT -
    BOTTOM_GAP;


  return {

    leftOutside:
      Math.round(
        areaX -
        WINDOW_WIDTH -
        20
      ),

    leftTarget:
      Math.round(
        areaX +
        LEFT_GAP
      ),

    rightOutside:
      Math.round(
        areaX +
        areaWidth +
        20
      ),

    y:
      Math.round(y)

  };

}


// =====================================================
// STOP MOVEMENT
// =====================================================

function stopMove() {

  if (
    moveTimer !== null
  ) {

    clearInterval(moveTimer);

    moveTimer = null;

  }

}


// =====================================================
// SAFE WINDOW POSITION
// =====================================================

function setWindowPosition(
  x,
  y
) {

  if (
    !win ||
    win.isDestroyed()
  ) {

    return false;

  }


  const finalX =
    Number(x);

  const finalY =
    Number(y);


  if (
    !Number.isFinite(finalX) ||
    !Number.isFinite(finalY)
  ) {

    console.error(
      'Invalid window position:',
      {
        x: finalX,
        y: finalY
      }
    );

    return false;

  }


  try {

    win.setBounds(
      {
        x: Math.round(finalX),
        y: Math.round(finalY),
        width: WINDOW_WIDTH,
        height: WINDOW_HEIGHT
      },
      false
    );

    return true;

  } catch (error) {

    console.error(
      'Window positioning error:',
      error
    );

    return false;

  }

}


// =====================================================
// WINDOW MOVEMENT
// =====================================================

function animateWindow(
  fromX,
  toX,
  duration,
  done
) {

  stopMove();


  if (
    !win ||
    win.isDestroyed()
  ) {

    return;

  }


  const position =
    getPositions();


  const startX =
    Number(fromX);

  const endX =
    Number(toX);

  const y =
    Number(position.y);

  const moveDuration =
    Number(duration);


  if (
    !Number.isFinite(startX) ||
    !Number.isFinite(endX) ||
    !Number.isFinite(y) ||
    !Number.isFinite(moveDuration)
  ) {

    console.error(
      'Invalid movement values:',
      {
        startX,
        endX,
        y,
        moveDuration
      }
    );

    return;

  }


  setWindowPosition(
    startX,
    y
  );


  const startTime =
    Date.now();


  moveTimer =
    setInterval(
      () => {

        if (
          !win ||
          win.isDestroyed()
        ) {

          stopMove();

          return;

        }


        const elapsed =
          Date.now() -
          startTime;


        const progress =
          Math.min(
            1,
            elapsed /
            moveDuration
          );


        // Smooth movement
        const eased =
          1 -
          Math.pow(
            1 - progress,
            3
          );


        const currentX =
          startX +
          (endX - startX) *
          eased;


        setWindowPosition(
          currentX,
          y
        );


        if (
          progress >= 1
        ) {

          stopMove();


          setWindowPosition(
            endX,
            y
          );


          if (
            typeof done ===
            'function'
          ) {

            done();

          }

        }

      },
      30
    );

}


// =====================================================
// SEND CHARACTER ANIMATION
// =====================================================

function sendAnimation(
  name
) {

  if (
    !win ||
    win.isDestroyed()
  ) {

    return;

  }


  win.webContents.send(
    'buddy:animation',
    name
  );

}


// =====================================================
// HIDE EVERYTHING
// =====================================================

function hideBuddy() {

  if (
    !win ||
    win.isDestroyed()
  ) {

    return;

  }


  stopMove();

  clearTimeout(actionTimer);
  actionTimer = null;

  win.webContents.send(
    'buddy:hide-ui'
  );

  win.hide();

}


// =====================================================
// CREATE MAIN WINDOW
// =====================================================

function createWindow() {

  win =
    new BrowserWindow({

      width:
        WINDOW_WIDTH,

      height:
        WINDOW_HEIGHT,

      frame: false,

      transparent: true,

      resizable: false,

      movable: false,

      alwaysOnTop: true,

      skipTaskbar: true,

      show: false,

      hasShadow: false,

      webPreferences: {

        preload:
          path.join(
            __dirname,
            'preload.js'
          ),

        contextIsolation: true,

        nodeIntegration: false

      }

    });


  win.setAlwaysOnTop(
    true,
    'floating'
  );


  win.loadFile(
    path.join(
      __dirname,
      'index.html'
    )
  );


  // Start automatically with Windows.
  if (
    process.platform ===
    'win32'
  ) {

    app.setLoginItemSettings({
      openAtLogin: false
    });

  }

}


// =====================================================
// REMINDER TIMER
// =====================================================


function startReminderTimer() {
  clearTimeout(reminderTimer);

  const reminderMs = getReminderIntervalMs();
  const seconds = reminderMs / 1000;

  console.log(
    `Next Water Buddy reminder in ${seconds} seconds.`
  );

  reminderTimer = setTimeout(() => {
    showReminder();
  }, reminderMs);
}

// =====================================================
// SHOW REMINDER
// =====================================================

function showReminder() {

  if (
    !win ||
    win.isDestroyed()
  ) {

    return;

  }


  // Cancel any previous action.
  clearTimeout(snoozeTimer);
  snoozeTimer = null;

  clearTimeout(actionTimer);
  actionTimer = null;

  stopMove();


  actionInProgress = false;


  const position =
    getPositions();


  const startX =
    Number(
      position.leftOutside
    );

  const targetX =
    Number(
      position.leftTarget
    );

  const y =
    Number(
      position.y
    );


  if (
    !Number.isFinite(startX) ||
    !Number.isFinite(targetX) ||
    !Number.isFinite(y)
  ) {

    console.error(
      'Invalid reminder position'
    );

    return;

  }


  // Hide message and buttons first.
  win.webContents.send(
    'buddy:hide-ui'
  );


  // Put buddy outside the screen.
  setWindowPosition(
    startX,
    y
  );


  // Show the window.
 win.show();


  // Character walks in.
  sendAnimation(
    'walkRight'
  );


  // Move to bottom-left.
  animateWindow(
    startX,
    targetX,
    ENTRANCE_DURATION,
    () => {

      if (
        !win ||
        win.isDestroyed()
      ) {

        return;

      }


      // Hold water glass.
      sendAnimation(
        'reminder'
      );


      // Small pause before showing UI.
      actionTimer =
        setTimeout(
          () => {

            if (
              !win ||
              win.isDestroyed()
            ) {

              return;

            }


            win.webContents.send(
              'reminder:show'
            );

          },
          150
        );

    }
  );

}


// =====================================================
// MOVE OUT RIGHT
// =====================================================

function moveOutRight(
  done
) {

  if (
    !win ||
    win.isDestroyed()
  ) {

    return;

  }


  const position =
    getPositions();


  const currentPosition =
    win.getPosition();


  const currentX =
    Number(
      currentPosition[0]
    );


  if (
    !Number.isFinite(currentX)
  ) {

    hideBuddy();

    if (
      typeof done ===
      'function'
    ) {

      done();

    }

    return;

  }


  // Happy.
  sendAnimation(
    'happy'
  );


  // Small pause for happy pose.
  actionTimer =
    setTimeout(
      () => {

        if (
          !win ||
          win.isDestroyed()
        ) {

          return;

        }


        // Walk right.
        sendAnimation(
          'walkRight'
        );


        animateWindow(
          currentX,
          position.rightOutside,
          EXIT_DURATION,
          () => {

            // Completely hide the Electron window
            // after the character leaves.
            hideBuddy();


            if (
              typeof done ===
              'function'
            ) {

              done();

            }

          }
        );

      },
      150
    );

}


// =====================================================
// MOVE OUT LEFT
// =====================================================

function moveOutLeft(
  done
) {

  if (
    !win ||
    win.isDestroyed()
  ) {

    return;

  }


  const position =
    getPositions();


  const currentPosition =
    win.getPosition();


  const currentX =
    Number(
      currentPosition[0]
    );


  if (
    !Number.isFinite(currentX)
  ) {

    hideBuddy();

    if (
      typeof done ===
      'function'
    ) {

      done();

    }

    return;

  }


  // Sad.
  sendAnimation(
    'sad'
  );


  // Small pause for sad pose.
  actionTimer =
    setTimeout(
      () => {

        if (
          !win ||
          win.isDestroyed()
        ) {

          return;

        }


        // Walk left.
        sendAnimation(
          'walkLeft'
        );


        animateWindow(
          currentX,
          position.leftOutside,
          EXIT_DURATION,
          () => {

            // Completely hide the Electron window
            // after the character leaves.
            hideBuddy();


            if (
              typeof done ===
              'function'
            ) {

              done();

            }

          }
        );

      },
      150
    );

}


// =====================================================
// USER PROFILE / PERSONALIZATION
// =====================================================

// NATIVE IMAGE PICKER
ipcMain.handle('avatar:choose', async () => {
  const result = await dialog.showOpenDialog(
    settingsWindow,
    {
      title: 'Choose your Water Buddy avatar',
      properties: ['openFile'],
      filters: [
        {
          name: 'Images',
          extensions: ['png', 'jpg', 'jpeg', 'webp', 'bmp', 'gif']
        }
      ]
    }
  );

  if (result.canceled || !result.filePaths.length) {
    return null;
  }

  const filePath = result.filePaths[0];

  const stats = fs.statSync(filePath);

  if (stats.size > 10 * 1024 * 1024) {
    throw new Error('Image must be smaller than 10 MB.');
  }

  const image = nativeImage.createFromPath(filePath);

  if (image.isEmpty()) {
    throw new Error('Could not open this image.');
  }

  const size = image.getSize();

  const scale = Math.min(
    1,
    320 / Math.max(size.width, size.height)
  );

  const resizedImage = scale < 1
    ? image.resize({
        width: Math.max(1, Math.round(size.width * scale)),
        height: Math.max(1, Math.round(size.height * scale))
      })
    : image;

  return `data:image/png;base64,${resizedImage.toPNG().toString('base64')}`;
});

ipcMain.handle('profile:get', () => readProfile());
// REMINDER INTERVAL SETTINGS

ipcMain.handle('settings:get-reminder-interval', () => {
  return readProfile().reminderIntervalMinutes;
});

ipcMain.handle('settings:save-reminder-interval', (_event, minutes) => {
  const allowedIntervals = [15, 30, 45, 60, 90, 120];

  if (!allowedIntervals.includes(minutes)) {
    throw new Error('Invalid reminder interval.');
  }

  const profile = readProfile();
  profile.reminderIntervalMinutes = minutes;

  writeProfile(profile);

  // Restart the timer using the newly selected interval.
  startReminderTimer();

  return minutes;
});
// SNOOZE DURATION SETTINGS

ipcMain.handle('settings:get-snooze-duration', () => {
  return readProfile().snoozeDurationMinutes;
});

ipcMain.handle('settings:save-snooze-duration', (_event, minutes) => {
  const allowedDurations = [5, 10, 15, 20, 30];

  if (!allowedDurations.includes(minutes)) {
    throw new Error('Invalid snooze duration.');
  }

  const profile = readProfile();
  profile.snoozeDurationMinutes = minutes;

  writeProfile(profile);

  return minutes;
});
ipcMain.handle('profile:save-name', (_event, name) => {
  if (typeof name !== 'string') {
    throw new Error('Name must be text.');
  }

  const cleanName = name.trim().slice(0, 30);
  if (!cleanName) {
    throw new Error('Please enter a name.');
  }

  const profile = readProfile();
  profile.name = cleanName;
  writeProfile(profile);
  sendProfileToBuddy();
  return profile;
});

ipcMain.handle('profile:save-avatar', (_event, avatarDataUrl) => {

  if (typeof avatarDataUrl !== 'string') {
    throw new Error('Invalid image.');
  }

  if (!avatarDataUrl.startsWith('data:image/png;base64,')) {
    throw new Error('Image must be converted to PNG first.');
  }

  if (avatarDataUrl.length > 14 * 1024 * 1024) {
    throw new Error('Image is too large. Please choose a smaller image.');
  }

  const profile = readProfile();

  profile.avatarDataUrl = avatarDataUrl;

  writeProfile(profile);
  sendProfileToBuddy();

  return profile;

});
// RESET AVATAR
ipcMain.handle('profile:reset-avatar', () => {
  const profile = readProfile();

  profile.avatarDataUrl = null;

  writeProfile(profile);
  sendProfileToBuddy();

  return profile;
});

// =====================================================
// ELECTRON START
// =====================================================

app.whenReady().then(
  () => {

    createWindow();
    createTray();

    // Ctrl+Shift+, opens personalization settings at any time.
    globalShortcut.register('CommandOrControl+Shift+,', openSettingsWindow);
    

    win.webContents.on(
      'did-finish-load',
      () => {

        startReminderTimer();
        
      }
    );

  }
);


// =====================================================
// YES, I DRANK
// =====================================================

ipcMain.on(
  'water:drank',
  () => {

    // Ignore accidental double clicks.
    if (actionInProgress) {
      return;
    }

    actionInProgress = true;


    clearTimeout(
      snoozeTimer
    );

    snoozeTimer = null;


    clearTimeout(
      reminderTimer
    );

    reminderTimer = null;


    clearTimeout(
      actionTimer
    );

    actionTimer = null;


    // Immediately hide buttons.
    if (
      win &&
      !win.isDestroyed()
    ) {

      win.webContents.send(
        'buddy:hide-ui'
      );

    }


    moveOutRight(
      () => {

        actionInProgress = false;

        // Start next 30-minute reminder.
        startReminderTimer();

      }
    );

  }
);


// =====================================================
// SNOOZE
// =====================================================

ipcMain.on(
  'water:snooze',
  () => {

    // Ignore accidental double clicks.
    if (actionInProgress) {
      return;
    }

    actionInProgress = true;


    clearTimeout(
      snoozeTimer
    );

    snoozeTimer = null;


    clearTimeout(
      reminderTimer
    );

    reminderTimer = null;


    clearTimeout(
      actionTimer
    );

    actionTimer = null;


    // Immediately hide buttons.
    if (
      win &&
      !win.isDestroyed()
    ) {

      win.webContents.send(
        'buddy:hide-ui'
      );

    }


    moveOutLeft(
      () => {

        actionInProgress = false;


// Return after the selected snooze duration.
snoozeTimer = setTimeout(() => {
  showReminder();
}, getSnoozeDurationMs());   }
    );

  }
);


// =====================================================
// CLEANUP
// =====================================================

app.on(
  'will-quit',
  () => {

    stopMove();
    globalShortcut.unregisterAll();

    if (tray) {
      tray.destroy();
      tray = null;
    }


    clearTimeout(
      reminderTimer
    );


    clearTimeout(
      snoozeTimer
    );


    clearTimeout(
      actionTimer
    );

  }
);


// =====================================================
// KEEP APP ALIVE
// =====================================================

app.on(
  'window-all-closed',
  (event) => {

    event.preventDefault();

  }
);