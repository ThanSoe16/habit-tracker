import { Capacitor } from '@capacitor/core';

export type ExportResult = 'downloaded' | 'shared' | 'cancelled';

function blobData(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return reject(new Error('Could not read export.'));
      resolve(reader.result.slice(reader.result.indexOf(',') + 1));
    };
    reader.onerror = () => reject(new Error('Could not read export.'));
    reader.readAsDataURL(blob);
  });
}

/** Download on the website; let installed mobile apps save through the system share sheet. */
export async function exportFile(blob: Blob, filename: string): Promise<ExportResult> {
  if (Capacitor.isNativePlatform()) {
    const [{ Filesystem, Directory }, { Share }] = await Promise.all([
      import('@capacitor/filesystem'),
      import('@capacitor/share'),
    ]);
    const path = `exports/${crypto.randomUUID()}/${filename.replace(/[/\\]/g, '-')}`;
    const saved = await Filesystem.writeFile({
      path,
      data: await blobData(blob),
      directory: Directory.Cache,
      recursive: true,
    });
    try {
      await Share.share({
        title: filename,
        files: [saved.uri],
        dialogTitle: 'Save or share export',
      });
      return 'shared';
    } catch (error) {
      if (error instanceof Error && /cancel/i.test(error.message)) return 'cancelled';
      throw error;
    } finally {
      await Filesystem.rmdir({
        path: path.slice(0, path.lastIndexOf('/')),
        directory: Directory.Cache,
        recursive: true,
      }).catch(() => undefined);
    }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'downloaded';
}
