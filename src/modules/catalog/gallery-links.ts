export function galleryPageHref(basePath: string, cursor: string): string {
  return `${basePath}/after/${cursor}`;
}
