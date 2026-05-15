/**
 * Generic API contract types. Use these to standardize how features
 * declare server responses and error shapes.
 */

export type ApiSuccess<T> = {
  ok: true;
  data: T;
};

export type ApiFailure = {
  ok: false;
  error: ApiErrorPayload;
};

export type ApiResult<T> = ApiSuccess<T> | ApiFailure;

export type ApiErrorPayload = {
  message: string;
  status: number;
  code?: string;
  fieldErrors?: Record<string, string[]>;
};

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code?: string;
  public readonly fieldErrors?: Record<string, string[]>;

  constructor(payload: ApiErrorPayload) {
    super(payload.message);
    this.name = "ApiClientError";
    this.status = payload.status;
    this.code = payload.code;
    this.fieldErrors = payload.fieldErrors;
  }
}
