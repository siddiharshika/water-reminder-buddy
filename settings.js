
const nameInput = document.getElementById('buddyName');
const reminderIntervalSelect = document.getElementById('reminderInterval');
const snoozeDurationSelect = document.getElementById('snoozeDuration');
const avatarPreview = document.getElementById('avatarPreview');
const chooseAvatarBtn = document.getElementById('chooseAvatar');
const resetAvatarBtn = document.getElementById('resetAvatar');
const saveChangesBtn = document.getElementById('saveChanges');
const statusText = document.getElementById('status');
const avatarFile = document.getElementById('avatarFile');

let currentProfile = { name: 'there', avatarDataUrl: null };

function showStatus(message, isError = false) {
  statusText.textContent = message;
  statusText.style.color = isError ? '#c0392b' : '#287a48';
}

function renderProfile(profile) {
  if (!profile) return;

  currentProfile = profile;
  nameInput.value = profile.name || '';
  avatarPreview.src = profile.avatarDataUrl || 'assets/reminder.png';
}

async function loadProfile() {
  try {
    const [profile, interval, snoozeDuration] = await Promise.all([
  window.waterBuddy.getProfile(),
  window.waterBuddy.getReminderInterval(),
  window.waterBuddy.getSnoozeDuration()
]);

renderProfile(profile);
reminderIntervalSelect.value = String(interval);
snoozeDurationSelect.value = String(snoozeDuration);
  } catch (error) {
    showStatus(error.message || 'Could not load settings.', true);
  }
}


// Choose and save avatar using native Windows dialog
chooseAvatarBtn.addEventListener('click', async () => {
  chooseAvatarBtn.disabled = true;
  showStatus('Opening image picker...');

  try {
    const pngData = await window.waterBuddy.chooseAvatar();

    if (!pngData) {
      showStatus('Image selection cancelled.');
      return;
    }

    showStatus('Saving image...');

    const profile = await window.waterBuddy.saveAvatar(pngData);

    renderProfile(profile);
    showStatus('Your avatar has been saved!');
  } catch (error) {
    showStatus(error.message || 'Could not upload image.', true);
  } finally {
    chooseAvatarBtn.disabled = false;
  }
});


// Reset avatar
resetAvatarBtn.addEventListener('click', async () => {
  resetAvatarBtn.disabled = true;

  try {
    const profile = await window.waterBuddy.resetAvatar();
    renderProfile(profile);
    showStatus('Original Water Buddy restored!');
  } catch (error) {
    showStatus(error.message || 'Could not reset avatar.', true);
  } finally {
    resetAvatarBtn.disabled = false;
  }
});

// Save name and reminder interval
saveChangesBtn.addEventListener('click', async () => {
  const name = nameInput.value.trim();
  const interval = Number(reminderIntervalSelect.value);

  if (!name) {
    showStatus('Please enter a name first.', true);
    return;
  }

  saveChangesBtn.disabled = true;

  try {
    const profile = await window.waterBuddy.saveName(name);
renderProfile(profile);

await window.waterBuddy.saveReminderInterval(interval);

const snoozeDuration = Number(snoozeDurationSelect.value);
await window.waterBuddy.saveSnoozeDuration(snoozeDuration);

showStatus('Your settings have been saved!');
  } catch (error) {
    showStatus(error.message || 'Could not save settings.', true);
  } finally {
    saveChangesBtn.disabled = false;
  }
});

loadProfile();
