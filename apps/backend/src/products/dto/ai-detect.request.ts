import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

/**
 * AI product detection request.
 *
 * Server-side validation is authoritative (API_CONTRACTS §1). The image format
 * itself is still checked by the controller so that a malformed payload keeps the
 * endpoint's established `{ detected: false, message }` response shape.
 */
export class AiDetectRequestDto {
  @ApiProperty({
    description: 'Base64 image carried as a `data:` URI',
    example: 'data:image/png;base64,iVBORw0KGgo...',
  })
  @IsString()
  @IsNotEmpty()
  imageBase64!: string;
}
