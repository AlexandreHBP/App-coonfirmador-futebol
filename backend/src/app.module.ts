/* Modulo raiz: agrega os modulos de contexto. */
import { Module } from '@nestjs/common';
import { HealthModule } from './modules/health/health.module.js';
import { HelloModule } from './modules/hello/hello.module.js';

@Module({ imports: [HealthModule, HelloModule] })
export class AppModule {}
