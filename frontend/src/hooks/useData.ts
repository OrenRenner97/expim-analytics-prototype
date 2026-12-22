/** Translate Query state once so UI code never depends on transport errors. */
import { skipToken, useQuery, useMutation, useQueryClient, isCancelledError } from '@tanstack/react-query';
import { ApiError } from '../api/client';
import { ErrorCode } from '../enums';
import { userMessage, fieldErrors } from '../lib/messages';
import { queryKeys } from './queryKeys';

interface Feedback {
  error: string | null;
  requestId: string | null;
}
export interface QueryResult<T> extends Feedback {
  data: T | undefined;
  loading: boolean;
  refetch: () => Promise<void>;
}
export interface MutationResult<Input, Output> extends Feedback {
  mutate: (input: Input) => Promise<Output>;
  pending: boolean;
  fieldErrors: Record<string, string>;
  reset: () => void;
}

function feedback(error: unknown): Feedback {
  if (error === null || isCancelledError(error) || (error instanceof Error && error.name === 'AbortError'))
    return { error: null, requestId: null };
  if (error instanceof ApiError)
    return { error: userMessage(error.code, error.message), requestId: error.requestId };
  return { error: userMessage(ErrorCode.UNKNOWN), requestId: null };
}

/** Preserve cancellation when a period change makes the previous response obsolete. */
export function useData<T>(
  queryKey: readonly unknown[],
  load?: (signal: AbortSignal) => Promise<T>,
): QueryResult<T> {
  const query = useQuery<T>({ queryKey, queryFn: load ? ({ signal }) => load(signal) : skipToken });
  return {
    data: query.data,
    loading: query.isLoading,
    ...feedback(query.error),
    refetch: async () => {
      if (load) await query.refetch();
    },
  };
}

/** Wait for active reports to refresh before reporting a successful mutation. */
export function useWrite<Input, Output>(
  save: (input: Input) => Promise<Output>,
): MutationResult<Input, Output> {
  const client = useQueryClient();
  const mutation = useMutation({
    mutationFn: (input: Input) => save(input),
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.all }),
  });
  const failure = mutation.error;
  const info = feedback(failure);
  return {
    mutate: mutation.mutateAsync,
    pending: mutation.isPending,
    reset: mutation.reset,
    ...info,
    fieldErrors:
      failure instanceof ApiError && info.error ? fieldErrors(failure.code, failure.details, info.error) : {},
  };
}
