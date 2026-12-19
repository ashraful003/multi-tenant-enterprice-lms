import { ApiProperty } from '@nestjs/swagger';

export class ApiResponseMeta {
  @ApiProperty({ required: false })
  requestId?: string;

  @ApiProperty({ required: false })
  page?: number;

  @ApiProperty({ required: false })
  limit?: number;

  @ApiProperty({ required: false })
  total?: number;

  @ApiProperty({ required: false })
  totalPages?: number;
}

export class ApiResponseDto<T> {
  @ApiProperty({ example: true })
  success: boolean;

  @ApiProperty({ example: 'Operation completed successfully' })
  message: string;

  data?: T;

  @ApiProperty({ type: ApiResponseMeta })
  meta?: ApiResponseMeta;
}

export class ApiErrorDetail {
  @ApiProperty({ example: 'VALIDATION_ERROR' })
  code: string;

  @ApiProperty({ required: false })
  details?: unknown;
}

export class ApiErrorResponseDto {
  @ApiProperty({ example: false })
  success: boolean;

  @ApiProperty({ example: 'An error occurred' })
  message: string;

  @ApiProperty({ type: ApiErrorDetail })
  error: ApiErrorDetail;

  @ApiProperty({ type: ApiResponseMeta })
  meta?: ApiResponseMeta;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}
