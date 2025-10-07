import { Module } from '@nestjs/common';
import { FlowController } from './flow.controller';
import { SwanModule } from '../swan/swan.module';

@Module({ imports: [SwanModule], controllers: [FlowController] })
export class FlowModule {}
