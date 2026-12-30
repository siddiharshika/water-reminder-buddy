const character = document.getElementById('character');
const drinkBtn = document.getElementById('drinkBtn');
const snoozeBtn = document.getElementById('snoozeBtn');
const message = document.getElementById('message');
const bubble = document.getElementById('bubble');
const actions = document.querySelector('.actions');
const settingsBtn = document.getElementById('settingsBtn');

const preloadImages = [
  'assets/idle1.png', 'assets/idle2.png', 'assets/idle3.png',
  'assets/walk_right1.png', 'assets/walk_right2.png',
  'assets/walk_right3.png', 'assets/walk_right4.png',
  'assets/walk_left1.png', 'assets/walk_left2.png',
  'assets/walk_left3.png', 'assets/walk_left4.png',
  'assets/reminder.png', 'assets/happy.png', 'assets/sad.png'
];

preloadImages.forEach((src) => {
  const img = new Image();
  img.src = src;
});

const frames = {
  idle: ['assets/idle1.png', 'assets/idle2.png', 'assets/idle3.png'],
  walkRight: [
    'assets/walk_right1.png', 'assets/walk_right2.png',
    'assets/walk_right3.png', 'assets/walk_right4.png'
  ],
  walkLeft: [
    'assets/walk_left1.png', 'assets/walk_left2.png',
    'assets/walk_left3.png', 'assets/walk_left4.png'
  ],
  reminder: ['assets/reminder.png'],
  happy: ['assets/happy.png'],
  sad: ['assets/sad.png']
};

let animationTimer = null;
let frameIndex = 0;
let actionLocked = false;
let currentProfile = { name: 'there', avatarDataUrl: null };
let customAvatarActive = false;

function hideUI() {
  bubble.style.opacity = '0';
  bubble.style.visibility = 'hidden';
  bubble.style.pointerEvents = 'none';
  actions.style.opacity = '0';
  actions.style.visibility = 'hidden';
  actions.style.pointerEvents = 'none';
  if (settingsBtn) settingsBtn.style.visibility = 'hidden';
}

function showUI() {
  bubble.style.opacity = '1';
  bubble.style.visibility = 'visible';
  bubble.style.pointerEvents = 'none';
  actions.style.opacity = '1';
  actions.style.visibility = 'visible';
  actions.style.pointerEvents = 'auto';
  if (settingsBtn) settingsBtn.style.visibility = 'visible';
}

function stopCharacterAnimation() {
  if (animationTimer !== null) {
    clearInterval(animationTimer);
    animationTimer = null;
  }
}

function startAnimation(name) {
  if (customAvatarActive || !frames[name]) return;

  stopCharacterAnimation();
  frameIndex = 0;

  const sequence = frames[name];
  character.src = sequence[0];

  if (sequence.length === 1) return;

  animationTimer = setInterval(() => {
    frameIndex = (frameIndex + 1) % sequence.length;
    character.src = sequence[frameIndex];
  }, 170);
}

function applyProfile(profile) {
  if (!profile) return;

  currentProfile = {
    name: typeof profile.name === 'string' && profile.name.trim()
      ? profile.name.trim()
      : 'there',
    avatarDataUrl: profile.avatarDataUrl || null
  };

  message.textContent =
    `Hey ${currentProfile.name}, it’s time to drink some water! 💧`;

  customAvatarActive = Boolean(currentProfile.avatarDataUrl);

  if (customAvatarActive) {
    stopCharacterAnimation();
    character.src = currentProfile.avatarDataUrl;
    character.classList.add('custom-avatar');
  } else {
    character.classList.remove('custom-avatar');
    character.src = 'assets/reminder.png';
  }
}

hideUI();

window.waterBuddy.getProfile()
  .then(applyProfile)
  .catch((error) => console.error('Could not load profile:', error));

window.waterBuddy.onProfileUpdated(applyProfile);
window.waterBuddy.onHide(hideUI);

window.waterBuddy.onShow(() => {
  actionLocked = false;
  applyProfile(currentProfile);
  drinkBtn.disabled = false;
  snoozeBtn.disabled = false;
  showUI();
});

window.waterBuddy.onAnimation((name) => startAnimation(name));

if (settingsBtn) {
  settingsBtn.addEventListener('click', () => {
    window.waterBuddy.openSettings();
  });
}
drinkBtn.addEventListener('click', (event) => {
  event.preventDefault();
  if (actionLocked || drinkBtn.disabled) return;

  actionLocked = true;
  hideUI();
  drinkBtn.disabled = true;
  snoozeBtn.disabled = true;
  window.waterBuddy.drank();
});

snoozeBtn.addEventListener('click', (event) => {
  event.preventDefault();
  if (actionLocked || snoozeBtn.disabled) return;

  actionLocked = true;
  hideUI();
  drinkBtn.disabled = true;
  snoozeBtn.disabled = true;
  window.waterBuddy.snooze();
});
