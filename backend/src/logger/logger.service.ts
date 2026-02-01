import { Injectable, LoggerService as NestLoggerService, ConsoleLogger } from '@nestjs/common';

@Injectable()
export class LoggerService extends ConsoleLogger implements NestLoggerService {
  log(message: any, ...optionalParams: any[]) {
    // Custom logic can go here
    super.log(message, ...optionalParams);
  }

  error(message: any, ...optionalParams: any[]) {
    super.error(message, ...optionalParams);
  }

  warn(message: any, ...optionalParams: any[]) {
    super.warn(message, ...optionalParams);
  }
}
