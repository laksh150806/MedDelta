import {openPdf} from './pdf-import.js';
import {openImage} from './ocr.js';

// Each local reader returns a cancellable preview session with pages, render,
// destroy and file provenance. A reader never writes comparison events.
export function createDocumentReader(readers) {
  const byExtension = new Map();
  for (const {extensions, open} of readers) {
    for (const ext of extensions) {
      if (byExtension.has(ext)) throw new Error('Duplicate document extension: ' + ext);
      byExtension.set(ext, open);
    }
  }
  return (file, options) => {
    const ext = file.name.match(/\.([a-z]+)$/i)?.[1].toLowerCase();
    const open = byExtension.get(ext);
    if (!open) throw new Error('Unsupported document type.');
    return open(file, options);
  };
}

export const openDocument = createDocumentReader([
  {extensions: ['pdf'], open: openPdf},
  {extensions: ['png', 'jpg', 'jpeg', 'webp'], open: openImage},
]);
