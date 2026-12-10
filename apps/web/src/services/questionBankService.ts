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
import { httpsCallable } from 'firebase/functions';
import type { QuestionBankItem, RegenerateSingleQuestionInput } from '@edudoc/shared';
import { db, functions } from '@/config/firebase';

export type QuestionBankCreateInput = Omit<
  QuestionBankItem,
  'id' | 'ownerId' | 'createdBy' | 'usageCount' | 'status' | 'createdAt' | 'updatedAt' | 'metadata'
>;

export const questionBankService = {
  async listQuestions(ownerId: string, maxItems = 100): Promise<QuestionBankItem[]> {
    const snap = await getDocs(
      query(
        collection(db, 'questionBankItems'),
        where('ownerId', '==', ownerId),
        orderBy('updatedAt', 'desc'),
        limit(maxItems),
      ),
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<QuestionBankItem, 'id'>) }));
  },

  async createQuestion(ownerId: string, payload: QuestionBankCreateInput): Promise<string> {
    const now = new Date().toISOString();
    const res = await addDoc(collection(db, 'questionBankItems'), {
      ...payload,
      ownerId,
      createdBy: ownerId,
      usageCount: 0,
      status: 'active',
      createdAt: now,
      updatedAt: now,
      metadata: {},
    });
    return res.id;
  },

  async updateQuestion(id: string, patch: Partial<QuestionBankItem>): Promise<void> {
    await updateDoc(doc(db, 'questionBankItems', id), {
      ...patch,
      updatedAt: new Date().toISOString(),
    });
  },

  async deleteQuestion(id: string): Promise<void> {
    await deleteDoc(doc(db, 'questionBankItems', id));
  },

  async regenerateSingleQuestion(input: RegenerateSingleQuestionInput): Promise<{
    stimulus: string;
    questionText: string;
    options: string[];
    answerKey: string;
    explanation: string;
    competency: string;
    indicator: string;
    score: number;
  }> {
    const fn = httpsCallable<
      RegenerateSingleQuestionInput,
      {
        stimulus: string;
        questionText: string;
        options: string[];
        answerKey: string;
        explanation: string;
        competency: string;
        indicator: string;
        score: number;
      }
    >(functions, 'regenerateSingleQuestion');
    const result = await fn(input);
    return result.data;
  },
};
