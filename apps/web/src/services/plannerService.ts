import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { AcademicScheduleItem } from '@edudoc/shared';
import { db } from '@/config/firebase';

export type ScheduleCreateInput = Omit<
  AcademicScheduleItem,
  'id' | 'ownerId' | 'createdBy' | 'createdAt' | 'updatedAt' | 'metadata'
>;

export const plannerService = {
  async listSchedules(ownerId: string): Promise<AcademicScheduleItem[]> {
    const snap = await getDocs(
      query(
        collection(db, 'academicSchedules'),
        where('ownerId', '==', ownerId),
        orderBy('date', 'asc'),
        limit(150),
      ),
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AcademicScheduleItem, 'id'>) }));
  },

  async createSchedule(ownerId: string, payload: ScheduleCreateInput): Promise<string> {
    const now = new Date().toISOString();
    const res = await addDoc(collection(db, 'academicSchedules'), {
      ...payload,
      ownerId,
      createdBy: ownerId,
      createdAt: now,
      updatedAt: now,
      metadata: {},
    });
    return res.id;
  },

  async updateSchedule(id: string, patch: Partial<AcademicScheduleItem>): Promise<void> {
    await updateDoc(doc(db, 'academicSchedules', id), {
      ...patch,
      updatedAt: new Date().toISOString(),
    });
  },

  async deleteSchedule(id: string): Promise<void> {
    await deleteDoc(doc(db, 'academicSchedules', id));
  },
};
