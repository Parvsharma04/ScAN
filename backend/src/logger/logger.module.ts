import { Module, MiddlewareConsumer, RequestMethod } from '@nestjs/common';
import { LoggerService } from './logger.service';
import { LoggingMiddleware } from './logging.middleware';

@Module({
    providers: [LoggerService],
    exports: [LoggerService],
})
export class LoggerModule {
    configure(consumer: MiddlewareConsumer) {
        consumer
            .apply(LoggingMiddleware)
            .forRoutes({ path: '*', method: RequestMethod.ALL });
    }
}
