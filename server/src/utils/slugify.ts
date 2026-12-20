export function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90)

  return base || 'item'
}

export async function generateUniqueSlug(
  input: string,
  existsFn: (slug: string) => Promise<boolean>
): Promise<string> {
  const base = slugify(input)
  let candidate = base
  let counter = 2

  while (await existsFn(candidate)) {
    candidate = `${base}-${counter}`
    counter += 1
    if (counter > 1000) {
      candidate = `${base}-${Date.now().toString(36)}`
      break
    }
  }

  return candidate
}
