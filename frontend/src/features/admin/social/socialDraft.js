import { adminSocialProfiles } from '@/services/adminService';

export const loadProfiles = () => adminSocialProfiles.list();

export const hasChanges = (saved, draft) =>
  saved.length !== draft.length || draft.some((profile, index) => profile._id !== saved[index]._id || profile.url !== saved[index].url);

/**
 * Va en serie a propósito: si una escritura falla, `error.saved` trae lo que la API ya confirmó,
 * así el reintento no repite un borrado ya hecho (404) aunque no haya recarga.
 */
export async function saveProfiles(saved, draft) {
  let confirmed = saved;
  try {
    const keptIds = new Set(draft.map((profile) => profile._id));
    for (const removed of saved.filter((profile) => !keptIds.has(profile._id))) {
      await adminSocialProfiles.remove(removed._id);
      confirmed = confirmed.filter((profile) => profile._id !== removed._id);
    }
    for (const profile of draft) {
      const current = confirmed.find((candidate) => candidate._id === profile._id);
      if (current.url === profile.url) continue;
      const updated = await adminSocialProfiles.update(profile._id, { url: profile.url });
      confirmed = confirmed.map((candidate) => (candidate._id === profile._id ? updated : candidate));
    }
    return confirmed;
  } catch (error) {
    error.saved = confirmed;
    throw error;
  }
}
