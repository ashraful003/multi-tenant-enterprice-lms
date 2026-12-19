import { PipeTransform, ArgumentMetadata, BadRequestException, Injectable } from '@nestjs/common';
import { ZodSchema, ZodError } from 'zod';

@Injectable()
export class ZodValidationPipe implements PipeTransform {
  constructor(private schema?: ZodSchema) {}

  transform(value: unknown, metadata: ArgumentMetadata) {
    if (!this.schema || metadata.type === 'custom') {
      return value;
    }

    const targetValue =
      value === undefined && (metadata.type === 'query' || metadata.type === 'body')
        ? {}
        : value;

    try {
      return this.schema.parse(targetValue);
    } catch (error) {
      if (error instanceof ZodError) {
        const formattedErrors = error.errors.map((err) => ({
          field: err.path.join('.'),
          message: err.message,
          code: err.code,
        }));
        throw new BadRequestException({
          code: 'VALIDATION_ERROR',
          message: 'Validation failed for request input',
          details: formattedErrors,
        });
      }
      throw new BadRequestException('Validation failed');
    }
  }
}
