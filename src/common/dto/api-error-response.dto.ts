import { ApiProperty } from '@nestjs/swagger';

/**
 * Standard NestJS error body: { statusCode, message, error? }.
 *
 * Deliberately carries no static examples: this one schema backs every
 * error response (400/401/403/404/409/429…), so a fixed example like
 * `statusCode: 400` would contradict the other responses in the docs UI.
 * Per-response meaning lives in each operation's response description.
 */
export class ApiErrorResponseDto {
  @ApiProperty()
  statusCode: number;

  @ApiProperty({
    description:
      'Error message, or validation messages when the request body fails validation.',
    anyOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
  })
  message: string | string[];

  @ApiProperty({ required: false })
  error?: string;
}
