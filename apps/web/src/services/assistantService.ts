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
import type { AssistantChatMessageItem, AssistantConversation } from '@edudoc/shared';
import { db } from '@/config/firebase';

/** Strip undefined optional context fields so Firestore addDoc/updateDoc never rejects them. */
function sanitizeContext(
  context: AssistantConversation['context'],
): AssistantConversation['context'] {
  const cleaned: AssistantConversation['context'] = {};
  if (context.educationLevel) cleaned.educationLevel = context.educationLevel;
  if (context.curriculum) cleaned.curriculum = context.curriculum;
  if (context.subject) cleaned.subject = context.subject;
  if (context.gradeLevel) cleaned.gradeLevel = context.gradeLevel;
  if (context.referenceIds && context.referenceIds.length > 0) {
    cleaned.referenceIds = context.referenceIds;
  }
  return cleaned;
}

export const assistantService = {
  async listConversations(ownerId: string): Promise<AssistantConversation[]> {
    const snap = await getDocs(
      query(
        collection(db, 'assistantConversations'),
        where('ownerId', '==', ownerId),
        orderBy('updatedAt', 'desc'),
        limit(50),
      ),
    );
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<AssistantConversation, 'id'>),
    }));
  },

  async createConversation(params: {
    ownerId: string;
    title: string;
    messages: AssistantChatMessageItem[];
    context: AssistantConversation['context'];
  }): Promise<AssistantConversation> {
    const now = new Date().toISOString();
    const payload: Omit<AssistantConversation, 'id'> = {
      ownerId: params.ownerId,
      createdBy: params.ownerId,
      title: params.title,
      messages: params.messages,
      context: sanitizeContext(params.context),
      status: 'active',
      createdAt: now,
      updatedAt: now,
      metadata: {},
    };
    const res = await addDoc(collection(db, 'assistantConversations'), payload);
    return { id: res.id, ...payload };
  },

  async updateMessages(
    conversationId: string,
    messages: AssistantChatMessageItem[],
    context?: AssistantConversation['context'],
  ): Promise<void> {
    await updateDoc(doc(db, 'assistantConversations', conversationId), {
      messages,
      ...(context ? { context: sanitizeContext(context) } : {}),
      updatedAt: new Date().toISOString(),
    });
  },

  async renameConversation(conversationId: string, title: string): Promise<void> {
    await updateDoc(doc(db, 'assistantConversations', conversationId), {
      title: title.trim(),
      updatedAt: new Date().toISOString(),
    });
  },

  async deleteConversation(conversationId: string): Promise<void> {
    await deleteDoc(doc(db, 'assistantConversations', conversationId));
  },
};
