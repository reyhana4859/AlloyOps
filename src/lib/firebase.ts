import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { FaultLog, ProductionLog, ProjectRecord } from '../types/production';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export async function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function signOutUser() {
  return signOut(auth);
}

// Strict payload sanitizers matching firebase-blueprint.json maxLength & allowlists
function clipStr(val: unknown, max: number): string {
  return String(val ?? '').trim().slice(0, max);
}

function safeNum(val: unknown, min = 0, max = 10_000_000): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, Math.round(n * 1000) / 1000));
}

function sanitizeLogForFirestore(
  entry: Omit<ProductionLog, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  uid: string,
  isCreate: boolean
) {
  const base: Record<string, unknown> = {
    ownerId: uid,
    date: clipStr(entry.date, 10),
    dayName: clipStr(entry.dayName, 20),
    shift: entry.shift,
    department: entry.department,
    workerName: clipStr(entry.workerName, 120),
    project: clipStr(entry.project, 80),
    hours: safeNum(entry.hours, 0, 24),
    remarks: clipStr(entry.remarks, 400),
    isNoWork: Boolean(entry.isNoWork),
    hasFault: Boolean(entry.hasFault),
    updatedAt: serverTimestamp(),
  };
  if (isCreate) base.createdAt = serverTimestamp();

  const optStrFields: Array<[keyof typeof entry, number]> = [
    ['subType', 40],
    ['description', 240],
    ['drawingNo', 120],
    ['partMarkNo', 120],
    ['plateSize', 80],
    ['pageNo', 60],
    ['siteName', 120],
    ['shiftTiming', 60],
    ['runningTime', 60],
  ];
  for (const [k, max] of optStrFields) {
    if (entry[k] !== undefined && entry[k] !== '') {
      base[k] = clipStr(entry[k], max);
    }
  }

  const optNumFields: Array<[keyof typeof entry, number]> = [
    ['qty', 1_000_000],
    ['weightKg', 10_000_000],
    ['groupWeightKg', 10_000_000],
    ['rmt', 1_000_000],
    ['lengthMm', 100_000],
    ['widthMm', 50_000],
    ['thickMm', 1_000],
    ['plateNos', 10_000],
    ['plateWeightKg', 10_000_000],
    ['jobWeightKg', 10_000_000],
    ['holesPerPlate', 10_000],
    ['holesQty', 1_000_000],
  ];
  for (const [k, max] of optNumFields) {
    if (entry[k] !== undefined && entry[k] !== null && entry[k] !== ('' as unknown)) {
      base[k] = safeNum(entry[k], 0, max);
    }
  }
  return base;
}

function sanitizeProjectForFirestore(
  proj: Omit<ProjectRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  uid: string,
  isCreate: boolean
) {
  const base: Record<string, unknown> = {
    ownerId: uid,
    code: clipStr(proj.code, 40),
    name: clipStr(proj.name, 140),
    status: proj.status,
    updatedAt: serverTimestamp(),
  };
  if (isCreate) base.createdAt = serverTimestamp();
  if (proj.clientName) base.clientName = clipStr(proj.clientName, 140);
  if (proj.location) base.location = clipStr(proj.location, 140);
  if (proj.deliveryDate) base.deliveryDate = clipStr(proj.deliveryDate, 20);
  if (proj.notes) base.notes = clipStr(proj.notes, 400);
  if (proj.targetWeightMt !== undefined && Number.isFinite(Number(proj.targetWeightMt))) {
    base.targetWeightMt = safeNum(proj.targetWeightMt, 0, 100_000);
  }
  return base;
}

function sanitizeFaultForFirestore(
  fault: Omit<FaultLog, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  uid: string,
  isCreate: boolean
) {
  const base: Record<string, unknown> = {
    ownerId: uid,
    date: clipStr(fault.date, 10),
    department: fault.department,
    machineName: clipStr(fault.machineName, 100),
    issueTitle: clipStr(fault.issueTitle, 200),
    downtimeMinutes: safeNum(fault.downtimeMinutes, 0, 10_080),
    severity: fault.severity,
    status: fault.status,
    updatedAt: serverTimestamp(),
  };
  if (isCreate) base.createdAt = serverTimestamp();
  if (fault.assignedTo) base.assignedTo = clipStr(fault.assignedTo, 100);
  if (fault.resolution) base.resolution = clipStr(fault.resolution, 400);
  return base;
}

export async function ensureUserProfile(uid: string, displayName: string, email: string) {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDocFromServer(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid,
        displayName: clipStr(displayName || 'SSBS Supervisor', 120),
        email: clipStr(email, 180),
        role: 'Supervisor',
        department: 'Production Control',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchUserWorkspace(uid: string): Promise<{
  logs: ProductionLog[];
  projects: ProjectRecord[];
  faults: FaultLog[];
}> {
  try {
    const logsQ = query(collection(db, 'productionLogs'), where('ownerId', '==', uid), limit(600));
    const projQ = query(collection(db, 'projects'), where('ownerId', '==', uid), limit(100));
    const faultQ = query(collection(db, 'faultLogs'), where('ownerId', '==', uid), limit(200));

    const [logsSnap, projSnap, faultSnap] = await Promise.all([
      getDocs(logsQ),
      getDocs(projQ),
      getDocs(faultQ),
    ]);

    const logs: ProductionLog[] = logsSnap.docs.map((d) => {
      const data = d.data();
      return {
        ...(data as unknown as ProductionLog),
        id: d.id,
        createdAt: undefined,
        updatedAt: undefined,
      };
    });

    const projects: ProjectRecord[] = projSnap.docs.map((d) => {
      const data = d.data();
      return {
        ...(data as unknown as ProjectRecord),
        id: d.id,
        createdAt: undefined,
        updatedAt: undefined,
      };
    });

    const faults: FaultLog[] = faultSnap.docs.map((d) => {
      const data = d.data();
      return {
        ...(data as unknown as FaultLog),
        id: d.id,
        createdAt: undefined,
        updatedAt: undefined,
      };
    });

    return { logs, projects, faults };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'productionLogs|projects|faultLogs');
  }
}

export async function saveProductionLogCloud(uid: string, entry: ProductionLog, isCreate: boolean) {
  const path = `productionLogs/${entry.id}`;
  try {
    const payload = sanitizeLogForFirestore(entry, uid, isCreate);
    if (isCreate) {
      await setDoc(doc(db, 'productionLogs', entry.id), payload);
    } else {
      await updateDoc(doc(db, 'productionLogs', entry.id), payload);
    }
  } catch (error) {
    handleFirestoreError(error, isCreate ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteProductionLogCloud(id: string) {
  const path = `productionLogs/${id}`;
  try {
    await deleteDoc(doc(db, 'productionLogs', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveProjectCloud(uid: string, project: ProjectRecord, isCreate: boolean) {
  const path = `projects/${project.id}`;
  try {
    const payload = sanitizeProjectForFirestore(project, uid, isCreate);
    if (isCreate) {
      await setDoc(doc(db, 'projects', project.id), payload);
    } else {
      await updateDoc(doc(db, 'projects', project.id), payload);
    }
  } catch (error) {
    handleFirestoreError(error, isCreate ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteProjectCloud(id: string) {
  const path = `projects/${id}`;
  try {
    await deleteDoc(doc(db, 'projects', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveFaultCloud(uid: string, fault: FaultLog, isCreate: boolean) {
  const path = `faultLogs/${fault.id}`;
  try {
    const payload = sanitizeFaultForFirestore(fault, uid, isCreate);
    if (isCreate) {
      await setDoc(doc(db, 'faultLogs', fault.id), payload);
    } else {
      await updateDoc(doc(db, 'faultLogs', fault.id), payload);
    }
  } catch (error) {
    handleFirestoreError(error, isCreate ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteFaultCloud(id: string) {
  const path = `faultLogs/${id}`;
  try {
    await deleteDoc(doc(db, 'faultLogs', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * User-initiated sync of seed/local data into Firestore in safe batched commits.
 */
export async function syncLocalWorkspaceToCloud(
  uid: string,
  logs: ProductionLog[],
  projects: ProjectRecord[],
  faults: FaultLog[]
): Promise<void> {
  try {
    const ops: Array<{ col: string; id: string; data: Record<string, unknown> }> = [
      ...logs.map((l) => ({
        col: 'productionLogs',
        id: l.id,
        data: sanitizeLogForFirestore(l, uid, true),
      })),
      ...projects.map((p) => ({
        col: 'projects',
        id: p.id,
        data: sanitizeProjectForFirestore(p, uid, true),
      })),
      ...faults.map((f) => ({
        col: 'faultLogs',
        id: f.id,
        data: sanitizeFaultForFirestore(f, uid, true),
      })),
    ];

    const chunkSize = 400;
    for (let i = 0; i < ops.length; i += chunkSize) {
      const batch = writeBatch(db);
      for (const op of ops.slice(i, i + chunkSize)) {
        batch.set(doc(db, op.col, op.id), op.data);
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batchSync');
  }
}
