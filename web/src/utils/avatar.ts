const AVATAR_PALETTE = [
  '#49673a',
  '#327383',
  '#6c4f77',
  '#8c5a32',
  '#3f5f8a',
  '#7a4646',
  '#486b66',
  '#5e7f49',
  '#40899b',
  '#735d3b',
  '#4b5478',
  '#6c623d',
]

export function deterministicAvatarColor(seed: string): string {
  const str = String(seed || 'BookWeave')
  let hash = 0
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0
  }
  return AVATAR_PALETTE[hash % AVATAR_PALETTE.length]
}
