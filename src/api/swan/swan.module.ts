import { Module } from '@nestjs/common';
import { SwanService } from './swan.service';
import { SwanWebController } from './swan.controller';
import { SwanAuthModule } from '../swan-auth/swan-auth.module';

@Module({
  imports: [SwanAuthModule],
  providers: [SwanService],
  controllers: [SwanWebController],
  exports: [SwanService],
})
export class SwanModule {}
