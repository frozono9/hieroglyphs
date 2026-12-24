// The app icon: a letter already found and a picture, in the boxes of the answer. The app
// shows it when it explains how to install it, and scripts/icon.mjs draws every other copy.
// Everything is our own drawing: Apple does not allow its emojis in an app icon.
const K = '#17131f'
const rays = [0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d="M0-122V-150" transform="rotate(${a})" stroke-width="34" stroke-linecap="round"/>`).join('')
export const boxes = `<g transform="translate(-6 -16)"><g transform="rotate(-9 345 385)"><rect x="110" y="150" width="470" height="470" rx="127" fill="${K}"/><text x="338" y="510" text-anchor="middle" font-family="Bricolage" font-weight="800" font-size="367" fill="#fff">J</text></g><g transform="rotate(8 675 655)"><rect x="440" y="420" width="470" height="470" rx="127" fill="#fff" stroke="${K}" stroke-width="47"/><g transform="translate(675 655)" stroke="${K}" fill="none">${rays}<circle r="76" fill="#ffd21f" stroke-width="30"/></g></g></g>`
export const appIcon = `<svg class="appIcon" viewBox="0 0 1024 1024" aria-hidden="true"><rect width="1024" height="1024" fill="#ffd21f"/>${boxes}</svg>`
