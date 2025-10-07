import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { SwanService } from './swan.service';
import { CreateAccountDto, GenerateOnboardingUrlDto } from './dtos';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

@ApiTags('Swan')
@ApiBearerAuth('bearer')
@Controller('swan')
export class SwanWebController {
  constructor(private readonly swan: SwanService) {}

  @Post('onboarding/url')
  @ApiOperation({
    summary: 'Generate onboarding URL for individual/company holder (GraphQL)',
  })
  @ApiResponse({ status: 201, description: 'Onboarding URL created' })
  genOnboarding(@Body() body: GenerateOnboardingUrlDto) {
    return this.swan.generateOnboardingUrl(
      body.kind,
      body.redirectUrl,
      body.input,
    );
  }

  @Post('accounts')
  @ApiOperation({ summary: 'Create wallet (account) for an account holder' })
  @ApiResponse({ status: 201, description: 'Account created' })
  createAccount(@Body() body: CreateAccountDto) {
    return this.swan.createAccount(body.accountHolderId, { label: body.label });
  }

  @Get('accounts/transactions')
  @ApiOperation({ summary: 'List transactions for a Swan account' })
  @ApiQuery({ name: 'accountId', required: true })
  listTx(@Query('accountId') accountId: string) {
    return this.swan.listTransactions(accountId);
  }
}
