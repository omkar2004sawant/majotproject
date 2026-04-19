import { supabase } from '@/integrations/supabase/client';

interface MongoRequest {
  action: string;
  collection: string;
  filter?: Record<string, unknown>;
  data?: unknown;
  sort?: Record<string, number>;
  limit?: number;
  pipeline?: Record<string, unknown>[];
}

export async function mongoQuery<T = unknown>(request: MongoRequest): Promise<T> {
  const { data, error } = await supabase.functions.invoke('mongodb-proxy', {
    body: request,
  });

  if (error) throw new Error(error.message || 'MongoDB query failed');
  if (data?.error) throw new Error(data.error);
  return data?.data as T;
}

// Convenience helpers
export const mongodb = {
  find: <T = unknown>(collection: string, filter?: Record<string, unknown>, sort?: Record<string, number>, limit?: number) =>
    mongoQuery<T[]>({ action: 'find', collection, filter, sort, limit }),

  findOne: <T = unknown>(collection: string, filter: Record<string, unknown>) =>
    mongoQuery<T | null>({ action: 'findOne', collection, filter }),

  insertOne: (collection: string, data: Record<string, unknown>) =>
    mongoQuery({ action: 'insertOne', collection, data }),

  updateOne: (collection: string, filter: Record<string, unknown>, data: Record<string, unknown>) =>
    mongoQuery({ action: 'updateOne', collection, filter, data }),

  deleteOne: (collection: string, filter: Record<string, unknown>) =>
    mongoQuery({ action: 'deleteOne', collection, filter }),

  count: (collection: string, filter?: Record<string, unknown>) =>
    mongoQuery<number>({ action: 'count', collection, filter }),
};
