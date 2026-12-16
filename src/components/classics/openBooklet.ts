import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist/legacy/build/pdf.mjs';
import worker from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';

GlobalWorkerOptions.workerSrc = worker;

// Loaded only after a local copy of the specific 129-page booklet has been selected.
export async function openBooklet(file: Uint8Array) {
  const task = getDocument({ data: file, isEvalSupported: false, useSystemFonts: true });
  try {
    const pdf = await task.promise;
    if (pdf.numPages !== 129) throw new Error('Unrecognised booklet');
    return pdf;
  } catch (error) {
    await task.destroy();
    throw error;
  }
}
