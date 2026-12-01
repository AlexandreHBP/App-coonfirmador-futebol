/**
 * @Cron decorator + CronSchedulerRegistry (Bull repeatable jobs on the 'scheduler' queue).
 * The registry discovers every provider method decorated with @Cron and registers it,
 * using a stable jobId so multiple instances never duplicate the schedule.
 * Must be provided in AppModule together with DiscoveryModule.
 */
import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import { type Queue } from 'bull';
import { DiscoveryService, MetadataScanner } from '@nestjs/core';

const CRON_METADATA_KEY = 'scheduler:cron';

export interface CronOptions {
  name?: string;
  timezone?: string;
}

interface CronMetadata {
  expression: string;
  options?: CronOptions;
}

export function Cron(
  expression: string,
  options?: CronOptions,
): MethodDecorator {
  return (target: object, propertyKey: string | symbol) => {
    Reflect.defineMetadata(
      CRON_METADATA_KEY,
      { expression, options },
      target,
      propertyKey,
    );
  };
}

@Injectable()
export class CronSchedulerRegistry implements OnModuleInit {
  private readonly logger = new Logger(CronSchedulerRegistry.name);

  constructor(
    @InjectQueue('scheduler') private readonly queue: Queue,
    private readonly discoveryService: DiscoveryService,
    private readonly metadataScanner: MetadataScanner,
  ) {}

  async onModuleInit(): Promise<void> {
    let total = 0;
    for (const wrapper of this.discoveryService.getProviders()) {
      const instance = wrapper.instance as Record<string, unknown> | null;
      if (!instance || typeof instance !== 'object') continue;
      const prototype = Object.getPrototypeOf(instance) as object | null;
      if (!prototype) continue;
      for (const methodName of this.metadataScanner.getAllMethodNames(
        prototype,
      )) {
        const metadata = Reflect.getMetadata(
          CRON_METADATA_KEY,
          prototype,
          methodName,
        ) as CronMetadata | undefined;
        if (metadata) {
          await this.registerJob(instance, methodName, metadata);
          total++;
        }
      }
    }
    this.logger.log(`Total schedulers registered: ${total}`);
  }

  private async registerJob(
    instance: Record<string, unknown>,
    methodName: string,
    { expression, options }: CronMetadata,
  ): Promise<void> {
    const jobName =
      options?.name || `${instance.constructor.name}.${methodName}`;
    try {
      await this.queue.add(
        jobName,
        { instance: instance.constructor.name, method: methodName },
        {
          repeat: { cron: expression, tz: options?.timezone || 'UTC' },
          jobId: `cron:${jobName}`,
        },
      );
      void this.queue.process(jobName, async (job) => {
        this.logger.debug(`Executing: ${job.name}`);
        await (instance[methodName] as () => Promise<void>).call(instance);
      });
      this.logger.log(`Scheduler registered: ${jobName} | Cron: ${expression}`);
    } catch (error) {
      this.logger.error(
        `Error registering scheduler ${jobName}`,
        (error as Error).stack,
      );
    }
  }
}
