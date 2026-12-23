export const repoUrl = import.meta.env.VITE_REPO_URL ?? 'https://github.com/'

/** Address of a file in `public/`, also when the site is not at the root of its domain. */
export function publicUrl(path: string): string {
  return import.meta.env.BASE_URL + path
}
