import { ValidationPipe } from '@nestjs/common';
import * as classTransformer from 'class-transformer';
import * as classValidator from 'class-validator';

export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    stopAtFirstError: true,
    // Resolve both packages from the workspace that owns the DTOs (ADR-027 D3).
    validatorPackage: classValidator,
    transformerPackage: classTransformer,
  });
}
