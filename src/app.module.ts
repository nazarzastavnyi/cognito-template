import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AuthModule } from '@api/auth/auth.module';
import { FlowModule } from './api/flow/flow.module';
import { SwanModule } from './api/swan/swan.module';
import { SwanAuthModule } from './api/swan-auth/swan-auth.module';

@Module({
  imports: [AuthModule, FlowModule, SwanModule, SwanAuthModule],
  controllers: [AppController],
  providers: [],
})
export class AppModule {}
