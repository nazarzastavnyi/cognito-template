// ───────────────────────────────────────────────────
// File: src/flow/flow.controller.ts
// ───────────────────────────────────────────────────
import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { SwanService } from '../swan/swan.service';
import { MerchantPayoutDto, WatchAndRewardDto } from '../swan/dtos';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

const userTxCounters = new Map<string, number>(); // demo only

@ApiTags('Flow')
@ApiBearerAuth('bearer')
@Controller('flow')
export class FlowController {
  constructor(private readonly swan: SwanService) {}

  @Post('cashback')
  @ApiOperation({ summary: 'Initiate cashback transfer (merchant → user)' })
  @ApiResponse({
    status: 201,
    description: 'Transfer initiated (may require consentUrl)',
  })
  async cashback(@Body() body: MerchantPayoutDto) {
    const res = await this.swan.initiateCreditTransfer({
      sourceAccountId: body.merchantAccountId,
      destinationAccountId: body.userAccountId,
      amountMinor: body.amountMinor,
      reference: body.reference ?? 'Lottery Cashback',
    });
    return { initiated: true, transfer: res };
  }

  @Post('watch-and-reward')
  @ApiOperation({
    summary: 'Check user transactions and auto‑reward on every 3rd txn',
  })
  async watchAndReward(@Body() body: WatchAndRewardDto) {
    const tx = await this.swan.listTransactions(body.userAccountId);
    const booked = Array.isArray(tx?.items)
      ? tx.items
      : Array.isArray(tx)
      ? tx
      : [];
    const count = booked.length;

    const prev = userTxCounters.get(body.userAccountId) ?? 0;
    userTxCounters.set(body.userAccountId, count);

    if (count >= 3 && Math.floor(count / 3) > Math.floor(prev / 3)) {
      const last = booked[0] ?? booked[booked.length - 1];
      const amountMinor = String(last?.amountMinor ?? '0');
      const res = await this.swan.initiateCreditTransfer({
        sourceAccountId: body.merchantAccountId,
        destinationAccountId: body.userAccountId,
        amountMinor,
        reference: 'Lottery Cashback (3rd txn rule)',
      });
      return {
        rewarded: true,
        rule: 'every 3rd transaction',
        transfer: res,
        note: res?.consentUrl
          ? 'Consent required: redirect to consentUrl'
          : 'Transfer initiated',
      };
    }
    return { rewarded: false, observedCount: count };
  }

  @Post('simulate/user-tx')
  @ApiOperation({
    summary: 'Sandbox helper: increment local counter for user txs',
  })
  simulate(
    @Body()
    body: {
      userAccountId: string;
      merchantAccountId: string;
      amountMinor?: string;
    },
  ) {
    const current = userTxCounters.get(body.userAccountId) ?? 0;
    const next = current + 1;
    userTxCounters.set(body.userAccountId, next);
    const willReward = next % 3 === 0;
    return {
      simulatedCount: next,
      willReward,
      tip: willReward ? 'Call /flow/cashback next' : undefined,
    };
  }

  @Get('counter')
  @ApiOperation({ summary: 'Read current demo counter for a user account' })
  @ApiQuery({ name: 'userAccountId', required: true })
  counter(@Query('userAccountId') userAccountId: string) {
    return { userAccountId, count: userTxCounters.get(userAccountId) ?? 0 };
  }
}
