/* Modulo Hello World. */
import { Module } from '@nestjs/common';
import { HelloController } from './hello.controller.js';
import { GetHelloUseCase } from './use-cases/get-hello.usecase.js';

@Module({ controllers: [HelloController], providers: [GetHelloUseCase] })
export class HelloModule {}
