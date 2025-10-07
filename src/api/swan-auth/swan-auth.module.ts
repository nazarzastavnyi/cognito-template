import { Module } from '@nestjs/common';
import { SwanAuthService } from './swan-auth.service';
import { SwanAuthController } from './swan-auth.controller';

@Module({
  providers: [SwanAuthService],
  controllers: [SwanAuthController],
  exports: [SwanAuthService],
})
export class SwanAuthModule {}
