/** The ids of the places in a printed book that its contents link to. */
export const chapterAnchor = (chapter: string) => `chapter-${chapter}`
/** Section ids are only unique in their chapter. */
export const sectionAnchor = (chapter: string, section: string) => `chapter-${chapter}-${section}`
