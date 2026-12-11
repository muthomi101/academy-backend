import { ApiProperty } from '@nestjs/swagger';

/** Standard NestJS error body: { statusCode, message, error? }. */
export class ApiErrorResponseDto {
  @ApiProperty({ example: 400 })
  statusCode: number;

  @ApiProperty({
    description:
      'Error message, or validation messages when the request body fails validation.',
    anyOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
    example: 'email must be an email',
  })
  message: string | string[];

  @ApiProperty({ example: 'Bad Request', required: false })
  error?: string;
}
