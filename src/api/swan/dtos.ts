import { IsEnum, IsOptional, IsString, IsUrl, IsIn } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class GenerateOnboardingUrlDto {
  @ApiProperty({ enum: ['individual', 'company'] })
  @IsIn(['individual', 'company'])
  kind!: 'individual' | 'company';

  @ApiPropertyOptional({
    description: 'Where Swan redirects after onboarding/consent',
  })
  @IsOptional()
  @IsUrl()
  redirectUrl?: string;

  @ApiPropertyOptional({
    description:
      'Prefill for Swan onboarding. Shape depends on "kind". See oneOf examples below.',
    oneOf: [
      {
        type: 'object',
        description: 'INDIVIDUAL input example',
        example: {
          accountCountry: 'FRA',
          language: 'en',
          email: 'john.doe@itomy.ch',
          residencyAddress: {
            addressLine1: '10 Rue de Rivoli',
            city: 'Paris',
            postalCode: '75004',
            country: 'FRA',
          },
          employmentStatus: 'Employee',
          monthlyIncome: 'Between1500And3000',
        },
      },
      {
        type: 'object',
        description: 'COMPANY input example',
        example: {
          language: 'en',
          email: 'ops@acme-merchant.fr',
          name: 'ACME Merchant SAS',
          registrationNumber: '532826785',
          residencyAddress: {
            addressLine1: '20 Avenue de France',
            city: 'Paris',
            postalCode: '75013',
            country: 'FRA',
          },
          businessActivity: 'Arts',
          monthlyPaymentVolume: 'Between10000And50000',
        },
      },
    ],
  })
  @IsOptional()
  input?: Record<string, any>;
}

export class CreateAccountDto {
  @ApiProperty({
    description: 'Account holder (user or company) identifier in Swan',
  })
  @IsString()
  accountHolderId!: string;

  @ApiPropertyOptional({ example: 'Main Wallet' })
  @IsOptional()
  @IsString()
  label?: string;
}

export class IssueCardDto {
  @ApiProperty({ example: 'acc_123' })
  @IsString()
  accountId!: string;

  @ApiProperty({ enum: ['virtual', 'physical'] })
  @IsEnum(['virtual', 'physical'] as any)
  kind!: 'virtual' | 'physical';
}

export class MerchantPayoutDto {
  @ApiProperty({ description: 'Merchant source wallet (Swan accountId)' })
  @IsString()
  merchantAccountId!: string;

  @ApiProperty({ description: 'User destination wallet (Swan accountId)' })
  @IsString()
  userAccountId!: string;

  @ApiProperty({
    description: 'Minor units amount, e.g. 1000 = 10.00 EUR',
    example: '1000',
  })
  @IsString()
  amountMinor!: string;

  @ApiPropertyOptional({ example: 'Lottery Cashback' })
  @IsOptional()
  @IsString()
  reference?: string;
}

export class WatchAndRewardDto {
  @ApiProperty({ description: 'User wallet to watch' })
  @IsString()
  userAccountId!: string;

  @ApiProperty({ description: 'Merchant wallet to pay cashback from' })
  @IsString()
  merchantAccountId!: string;

  @ApiPropertyOptional({ example: 'third_tx_amount' })
  @IsOptional()
  @IsString()
  policy?: string; // default: third_tx_amount
}
