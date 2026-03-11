export interface ApiEnvelope<T> {
  data: T;
  meta?: {
    cursor?: string;
    total?: number;
  };
  error?: string;
}
