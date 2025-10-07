import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { randomUUID } from 'crypto';
import { SwanAuthService } from './swan-auth.service';

const sessions = new Map<string, any>(); // demo-only store for user tokens

@ApiTags('Swan-Auth')
@Controller('swan-auth')
export class SwanAuthController {
  constructor(private readonly auth: SwanAuthService) {}

  @Get('project-token')
  @ApiOperation({
    summary: 'Get (and cache) a project access token via client_credentials',
  })
  getProject() {
    return this.auth.getProjectToken();
  }

  @Get('start')
  @ApiOperation({
    summary:
      'Build user authorization URL and return it (state is random by default)',
  })
  start(@Query('state') state?: string, @Query('scopes') scopes?: string) {
    const s = state || randomUUID();
    const url = this.auth.getUserAuthUrl(
      s,
      scopes ? scopes.split(' ') : undefined,
    );
    return { state: s, url };
  }

  @Post('callback')
  @ApiOperation({
    summary:
      'Exchange authorization code for user token and store in demo session',
  })
  @ApiResponse({ status: 201 })
  async callback(@Body() body: { code: string; state: string }) {
    const token = await this.auth.exchangeCode(body.code);
    sessions.set(body.state, token);
    return { ok: true, sessionId: body.state, token };
  }

  @Post('refresh')
  @ApiOperation({ summary: 'Refresh a user token using refresh_token' })
  async refresh(@Body() body: { refreshToken: string }) {
    return this.auth.refreshUserToken(body.refreshToken);
  }

  @Get('session')
  @ApiOperation({ summary: 'Read stored user token by sessionId (demo only)' })
  @ApiQuery({ name: 'sessionId', required: true })
  getSession(@Query('sessionId') sessionId: string) {
    return sessions.get(sessionId) || null;
  }
}
