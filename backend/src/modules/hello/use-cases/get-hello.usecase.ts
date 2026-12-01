/* Caso de uso: monta a saudacao com o horario atual (ISO UTC). */
import { Injectable } from '@nestjs/common';
import { HelloResponseDto } from '../dto/hello-response.dto.js';

@Injectable()
export class GetHelloUseCase {
  execute(): HelloResponseDto {
    return { message: 'Hello World', timestamp: new Date().toISOString() };
  }
}
