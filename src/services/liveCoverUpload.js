import { deleteObject, getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { auth, storage } from '../firebase.js';
import { normalizeLiveCoverUrl } from './liveCoverUrl.js';

export const LIVE_COVER_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const LIVE_COVER_MAX_SIZE = 5 * 1024 * 1024;
const UPLOAD_TIMEOUT_MS = 30_000;

export async function uploadLiveCover(file, onProgress = () => {}, onDiag = null) {
  const diag = onDiag || (() => {});

  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required');
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const id = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const objectRef = ref(storage, `live-covers/${uid}/${id}/cover.${ext}`);

  diag(`AUTH uid=${uid.slice(0, 8)}…`);
  diag(`STORAGE path=live-covers/${uid.slice(0, 8)}…/${id.slice(0, 8)}…/cover.${ext}`);
  diag(`UPLOAD file size=${file.size} type="${file.type}"`);

  try {
    const task = uploadBytesResumable(objectRef, file, { contentType: file.type });
    diag(`TASK created state=${task.snapshot.state}`);

    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        diag(`TIMEOUT fired after ${UPLOAD_TIMEOUT_MS}ms — cancelling task`);
        task.cancel();
        reject(new Error('Upload timed out — check your connection and try again'));
      }, UPLOAD_TIMEOUT_MS);

      task.on(
        'state_changed',
        snap => {
          const pct = Math.round((snap.bytesTransferred / snap.totalBytes) * 100);
          onProgress(pct);
          if (pct === 0 || pct % 10 === 0 || pct === 100) {
            diag(`PROGRESS ${pct}% (${snap.bytesTransferred}/${snap.totalBytes}) state=${snap.state}`);
          }
        },
        err => {
          diag(`ERROR code=${err.code} serverResponse=${err.serverResponse} msg=${err.message}`);
          clearTimeout(timer);
          reject(err);
        },
        () => {
          diag(`COMPLETE`);
          clearTimeout(timer);
          resolve();
        },
      );
    });

    diag(`DOWNLOAD_URL fetching…`);
    const url = normalizeLiveCoverUrl(await getDownloadURL(objectRef));
    diag(`DOWNLOAD_URL ok len=${url.length}`);
    return { objectRef, url };
  } catch (error) {
    diag(`CAUGHT ${error.message}`);
    await deleteObject(objectRef).catch(() => {});
    throw error;
  }
}

export async function deleteUploadedCover(objectRef) {
  if (objectRef) await deleteObject(objectRef).catch(() => {});
}
