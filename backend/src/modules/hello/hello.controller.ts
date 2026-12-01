/* GET /api/v1/hello - controller fino, delega ao use-case. */
import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { HelloResponseDto } from './dto/hello-response.dto.js';
import { GetHelloUseCase } from './use-cases/get-hello.usecase.js';

@ApiTags('hello')
@Controller('v1/hello')
export class HelloController {
  constructor(private readonly getHello: GetHelloUseCase) {}

  @Get()
  @ApiOkResponse({ type: HelloResponseDto })
  handle(): HelloResponseDto {
    return this.getHello.execute();
  }
}
