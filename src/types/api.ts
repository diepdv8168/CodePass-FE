export interface PaginationMeta {
  current_page: number;
  per_page: number;
  total: number;
  total_pages: number;
}

export interface ApiSuccessEnvelope<T> {
  success: true;
  statusCode: number;
  message: string;
  data: T;
  meta?: PaginationMeta;
  timestamp: string;
}

export interface ApiErrorEnvelope {
  success: false;
  statusCode: number;
  message: string;
  errors?: Record<string, string[]>;
  meta?: {
    required_roles?: string[];
    your_role?: string;
  };
  data: null;
  timestamp: string;
}

export interface PaginatedResult<T> {
  items: T[];
  meta: PaginationMeta;
  message: string;
}

export class ApiRequestError extends Error {
  public readonly statusCode: number;
  public readonly errors?: Record<string, string[]>;
  public readonly meta?: ApiErrorEnvelope["meta"];

  constructor(
    message: string,
    statusCode: number,
    errors?: Record<string, string[]>,
    meta?: ApiErrorEnvelope["meta"]
  ) {
    super(message);
    this.name = "ApiRequestError";
    this.statusCode = statusCode;
    this.errors = errors;
    this.meta = meta;
  }

  getFieldError(field: string): string | undefined {
    return this.errors?.[field]?.[0];
  }
}
