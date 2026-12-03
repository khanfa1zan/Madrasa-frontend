
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface ApiErrorResponse {
  status: number;
  message: string;
  timestamp?: string;
  errors?: Record<string, string>;
}
