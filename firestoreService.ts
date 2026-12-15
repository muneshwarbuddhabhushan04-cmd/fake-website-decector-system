import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  BodyAnalysis,
  ChatConversation,
  ChatMessageRecord,
  FaceAnalysis,
  SavedOutfit,
  SkinColorAnalysis,
  UserPhotoRecord,
  UserStyleProfile,
  VirtualTryOnJob,
} from '../types/fitystyle';

function stripUndefined<T extends Record<string, unknown>>(obj: T): T {
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) clean[k] = v;
  }
  return clean as T;
}

export async function ensureUserAccountDoc(uid: string, email: string, displayName?: string) {
  const ref = doc(db, 'users', uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(
        ref,
        stripUndefined({
          uid,
          email: email.slice(0, 254),
          displayName: displayName?.slice(0, 120) || 'Member',
          role: 'member',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
  }
}

export async function getUserStyleProfile(uid: string): Promise<UserStyleProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'user_profiles', uid));
    return snap.exists() ? (snap.data() as UserStyleProfile) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `user_profiles/${uid}`);
  }
}

export async function saveUserStyleProfile(
  uid: string,
  profile: Omit<UserStyleProfile, 'uid' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const ref = doc(db, 'user_profiles', uid);
  try {
    const existing = await getDoc(ref);
    const bounded = stripUndefined({
      ...profile,
      uid,
      stylePreferences: (profile.stylePreferences ?? []).slice(0, 25),
      fitPreferences: (profile.fitPreferences ?? []).slice(0, 20),
      clothingCategories: (profile.clothingCategories ?? []).slice(0, 60),
      frameStyles: (profile.frameStyles ?? []).slice(0, 15),
      accessories: (profile.accessories ?? []).slice(0, 15),
      footwear: (profile.footwear ?? []).slice(0, 15),
      occasions: (profile.occasions ?? []).slice(0, 20),
    });

    if (!existing.exists()) {
      await setDoc(ref, {
        ...bounded,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ...bounded,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `user_profiles/${uid}`);
  }
}

export async function savePhotoMetadata(record: Omit<UserPhotoRecord, 'createdAt'>): Promise<void> {
  try {
    await setDoc(
      doc(db, 'user_photos', record.id),
      stripUndefined({
        ...record,
        createdAt: serverTimestamp(),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `user_photos/${record.id}`);
  }
}

export async function listUserPhotoMetadata(uid: string): Promise<UserPhotoRecord[]> {
  try {
    const q = query(
      collection(db, 'user_photos'),
      where('uid', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserPhotoRecord);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'user_photos');
  }
}

export async function deletePhotoMetadata(photoId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'user_photos', photoId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `user_photos/${photoId}`);
  }
}

export async function saveFaceAnalysis(analysis: Omit<FaceAnalysis, 'createdAt'>): Promise<void> {
  try {
    await setDoc(
      doc(db, 'face_analyses', analysis.id),
      stripUndefined({
        ...analysis,
        spectacleRecommendations: (analysis.spectacleRecommendations ?? []).slice(0, 12),
        sunglassesRecommendations: (analysis.sunglassesRecommendations ?? []).slice(0, 12),
        hairstyleSuggestions: (analysis.hairstyleSuggestions ?? []).slice(0, 12),
        createdAt: serverTimestamp(),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `face_analyses/${analysis.id}`);
  }
}

export async function getLatestFaceAnalysis(uid: string): Promise<FaceAnalysis | null> {
  try {
    const q = query(
      collection(db, 'face_analyses'),
      where('uid', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(1)
    );
    const snap = await getDocs(q);
    return snap.empty ? null : (snap.docs[0].data() as FaceAnalysis);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'face_analyses');
  }
}

export async function saveBodyAnalysis(analysis: Omit<BodyAnalysis, 'createdAt'>): Promise<void> {
  try {
    await setDoc(
      doc(db, 'body_analyses', analysis.id),
      stripUndefined({
        ...analysis,
        fitSuggestions: (analysis.fitSuggestions ?? []).slice(0, 12),
        silhouetteRecommendations: (analysis.silhouetteRecommendations ?? []).slice(0, 12),
        createdAt: serverTimestamp(),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `body_analyses/${analysis.id}`);
  }
}

export async function getLatestBodyAnalysis(uid: string): Promise<BodyAnalysis | null> {
  try {
    const q = query(
      collection(db, 'body_analyses'),
      where('uid', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(1)
    );
    const snap = await getDocs(q);
    return snap.empty ? null : (snap.docs[0].data() as BodyAnalysis);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'body_analyses');
  }
}

export async function saveSkinAnalysis(analysis: Omit<SkinColorAnalysis, 'createdAt'>): Promise<void> {
  try {
    await setDoc(
      doc(db, 'skin_analyses', analysis.id),
      stripUndefined({
        ...analysis,
        palette: (analysis.palette ?? []).slice(0, 24),
        combinations: (analysis.combinations ?? []).slice(0, 16),
        createdAt: serverTimestamp(),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `skin_analyses/${analysis.id}`);
  }
}

export async function getLatestSkinAnalysis(uid: string): Promise<SkinColorAnalysis | null> {
  try {
    const q = query(
      collection(db, 'skin_analyses'),
      where('uid', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(1)
    );
    const snap = await getDocs(q);
    return snap.empty ? null : (snap.docs[0].data() as SkinColorAnalysis);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'skin_analyses');
  }
}

export async function saveOutfitRecord(outfit: Omit<SavedOutfit, 'createdAt'>): Promise<void> {
  try {
    await setDoc(
      doc(db, 'saved_outfits', outfit.id),
      stripUndefined({
        ...outfit,
        items: outfit.items.slice(0, 12),
        createdAt: serverTimestamp(),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `saved_outfits/${outfit.id}`);
  }
}

export async function listSavedOutfits(uid: string): Promise<SavedOutfit[]> {
  try {
    const q = query(
      collection(db, 'saved_outfits'),
      where('uid', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as SavedOutfit);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'saved_outfits');
  }
}

export async function deleteSavedOutfit(outfitId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'saved_outfits', outfitId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `saved_outfits/${outfitId}`);
  }
}

export async function createChatConversation(uid: string, id: string, title: string): Promise<void> {
  try {
    await setDoc(doc(db, 'chat_conversations', id), {
      id,
      uid,
      title: title.slice(0, 140),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `chat_conversations/${id}`);
  }
}

export async function listChatConversations(uid: string): Promise<ChatConversation[]> {
  try {
    const q = query(
      collection(db, 'chat_conversations'),
      where('uid', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ChatConversation);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'chat_conversations');
  }
}

export async function addChatMessage(
  conversationId: string,
  msg: Omit<ChatMessageRecord, 'createdAt'>
): Promise<void> {
  try {
    await setDoc(doc(db, 'chat_conversations', conversationId, 'messages', msg.id), {
      ...msg,
      content: msg.content.slice(0, 6000),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.CREATE,
      `chat_conversations/${conversationId}/messages/${msg.id}`
    );
  }
}

export async function listChatMessages(conversationId: string): Promise<ChatMessageRecord[]> {
  try {
    const q = query(
      collection(db, 'chat_conversations', conversationId, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(80)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ChatMessageRecord);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `chat_conversations/${conversationId}/messages`);
  }
}

export async function deleteChatConversation(conversationId: string): Promise<void> {
  try {
    const msgs = await listChatMessages(conversationId);
    for (const m of msgs) {
      await deleteDoc(doc(db, 'chat_conversations', conversationId, 'messages', m.id));
    }
    await deleteDoc(doc(db, 'chat_conversations', conversationId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `chat_conversations/${conversationId}`);
  }
}

export async function saveTryOnJobRecord(job: Omit<VirtualTryOnJob, 'createdAt' | 'updatedAt' | 'resultDataUrl'>): Promise<void> {
  try {
    await setDoc(
      doc(db, 'virtual_tryon_jobs', job.id),
      stripUndefined({
        ...job,
        status: job.status === 'failed' || job.status === 'completed' ? 'queued' : job.status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `virtual_tryon_jobs/${job.id}`);
  }
}

export async function deleteAllUserFirestoreData(uid: string): Promise<void> {
  const collectionsToPurge = [
    'user_photos',
    'face_analyses',
    'body_analyses',
    'skin_analyses',
    'saved_outfits',
    'virtual_tryon_jobs',
    'chat_conversations',
  ];

  for (const colName of collectionsToPurge) {
    const q = query(collection(db, colName), where('uid', '==', uid), limit(100));
    const snap = await getDocs(q);
    for (const docSnap of snap.docs) {
      if (colName === 'chat_conversations') {
        await deleteChatConversation(docSnap.id);
      } else {
        await deleteDoc(doc(db, colName, docSnap.id));
      }
    }
  }

  await deleteDoc(doc(db, 'user_profiles', uid)).catch(() => undefined);
  await deleteDoc(doc(db, 'users', uid)).catch(() => undefined);
}
