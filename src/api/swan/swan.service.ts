import { Injectable } from '@nestjs/common';
import axios, { AxiosInstance } from 'axios';
import { SwanAuthService } from '../swan-auth/swan-auth.service';

@Injectable()
export class SwanService {
  private rest: AxiosInstance;
  private gql: AxiosInstance;

  constructor(private readonly swanAuth: SwanAuthService) {
    const baseURL =
      process.env.SWAN_BASE_URL ?? 'https://api.swan.io/sandbox-partner';
    const graphURL = process.env.SWAN_GRAPHQL_URL ?? `${baseURL}/graphql`;

    this.rest = axios.create({ baseURL, timeout: 20000 });
    this.gql = axios.create({ baseURL: graphURL, timeout: 20000 });

    // Attach project token automatically for each request
    const attachToken = async (config: any) => {
      const token = await this.swanAuth.getProjectToken();
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token.access_token}`;
      return config;
    };
    this.rest.interceptors.request.use(attachToken);
    this.gql.interceptors.request.use(attachToken);
  }

  // ——— Onboarding (GraphQL) ———
  async generateOnboardingUrl(
    kind: 'individual' | 'company',
    redirectUrl?: string,
    input?: Record<string, any>,
  ) {
    const INDIVIDUAL_MUT = `
    mutation OnboardIndividual($input: OnboardIndividualAccountHolderInput!) {
      onboardIndividualAccountHolder(input: $input) {
        __typename
        ... on OnboardIndividualAccountHolderSuccessPayload {
          onboarding { id onboardingUrl statusInfo { status } }
        }
        ... on ForbiddenRejection { message }
        ... on ValidationRejection { message }
      }
    }`;

    const COMPANY_MUT = `
    mutation OnboardCompany($input: OnboardCompanyAccountHolderInput!) {
      onboardCompanyAccountHolder(input: $input) {
        __typename
        ... on OnboardCompanyAccountHolderSuccessPayload {
          onboarding { id onboardingUrl statusInfo { status } }
        }
        ... on ForbiddenRejection { message }
        ... on ValidationRejection { message }
      }
    }`;

    const buildIndividual = (raw: Record<string, any> = {}) => ({
      accountCountry: raw.accountCountry ?? 'FRA',
      language: raw.language ?? 'en',
      email: raw.email,
      residencyAddress: raw.residencyAddress,
      employmentStatus: raw.employmentStatus,
      monthlyIncome: raw.monthlyIncome,
      // add redirect only after it works, and only if allowed for your project:
      ...(redirectUrl ? { oAuthRedirectParameters: { redirectUrl } } : {}),
    });

    const buildCompany = (raw: Record<string, any> = {}) => ({
      accountCountry: raw.accountCountry ?? 'FRA',
      language: raw.language ?? 'en',
      ...(redirectUrl ? { oAuthRedirectParameters: { redirectUrl } } : {}),
      ...raw,
    });

    const query = kind === 'individual' ? INDIVIDUAL_MUT : COMPANY_MUT;
    const built =
      kind === 'individual' ? buildIndividual(input) : buildCompany(input);

    const { access_token } = await this.swanAuth.getProjectToken(); // <-- key difference
    const { data } = await this.gql.post(
      '',
      { query, variables: { input: built } },
      { headers: { Authorization: `Bearer ${access_token}` } },
    );

    const node =
      data?.data?.onboardIndividualAccountHolder ??
      data?.data?.onboardCompanyAccountHolder;

    if (node?.onboarding?.onboardingUrl) {
      return {
        onboardingUrl: node.onboarding.onboardingUrl as string,
        status: node.onboarding?.statusInfo?.status as string | undefined,
      };
    }
    return {
      error: true,
      node,
      tip: 'Non-success union (Forbidden/Validation).',
    };
  }

  createAccount(accountHolderId: string, input: { label?: string }) {
    return this.rest
      .post(`/account-holders/${accountHolderId}/accounts`, input)
      .then((r) => r.data);
  }
  getAccount(accountId: string) {
    return this.rest.get(`/accounts/${accountId}`).then((r) => r.data);
  }
  listTransactions(accountId: string) {
    return this.rest
      .get(`/accounts/${accountId}/transactions`)
      .then((r) => r.data);
  }

  // Credit transfer (needs user token or impersonation)
  async initiateCreditTransfer(params: {
    sourceAccountId: string;
    destinationAccountId?: string;
    destinationIban?: string;
    destinationName?: string;
    amountMinor: string;
    reference?: string;
    userAccessToken?: string; // if provided, use it
    impersonateUserId?: string; // or impersonate via header
  }) {
    const mutation = `mutation InitiateCreditTransfer($input: CreditTransferInput!) {
initiateCreditTransfers(input: [$input]) { id status consentUrl }
}`;

    const input: any = {
      sourceAccountId: params.sourceAccountId,
      amountMinor: params.amountMinor,
      reference: params.reference ?? 'Lottery Cashback',
    };
    if (params.destinationAccountId)
      input.destinationAccountId = params.destinationAccountId;
    else input.destinationIban = params.destinationIban;
    if (params.destinationName) input.destinationName = params.destinationName;

    const headers: any = {};
    if (params.userAccessToken)
      headers.Authorization = `Bearer ${params.userAccessToken}`; // user token path
    // else default project token is attached by interceptor
    if (params.impersonateUserId)
      headers['x-swan-user-id'] = params.impersonateUserId;

    const res = await this.gql.post(
      '',
      { query: mutation, variables: { input } },
      { headers },
    );
    return res.data?.data?.initiateCreditTransfers?.[0] ?? res.data;
  }
}
