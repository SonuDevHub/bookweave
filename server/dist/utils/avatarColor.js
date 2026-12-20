const AVATAR_PALETTE = [
    '#5e7f49', // sage green
    '#40899b', // muted teal
    '#8b5e3c', // warm sienna
    '#6d597a', // muted plum
    '#355070', // slate indigo
    '#a45a52', // dusty terracotta
    '#52796f', // eucalyptus
    '#a67c2e', // antique ochre
];
export function pickAvatarColor(seed) {
    if (!seed) {
        return AVATAR_PALETTE[Math.floor(Math.random() * AVATAR_PALETTE.length)];
    }
    let hash = 0;
    for (let i = 0; i < seed.length; i += 1) {
        hash = (hash * 31 + seed.charCodeAt(i)) | 0;
    }
    return AVATAR_PALETTE[Math.abs(hash) % AVATAR_PALETTE.length];
}
export function getRandomAvatarColor() {
    return AVATAR_PALETTE[Math.floor(Math.random() * AVATAR_PALETTE.length)];
}
//# sourceMappingURL=avatarColor.js.map