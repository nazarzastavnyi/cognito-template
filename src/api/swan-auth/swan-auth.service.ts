import { Injectable } from '@nestjs/common';
import axios from 'axios';

export type ProjectToken = {
  access_token: string;
  token_type: string;
  expires_in: number;
  scope?: string;
};
export type UserToken = ProjectToken & {
  refresh_token?: string;
  id_token?: string;
};

@Injectable()
export class SwanAuthService {
  private cachedProject?: { token: ProjectToken; expAt: number };

  private oauthBase = process.env.SWAN_OAUTH_BASE || 'https://oauth.swan.io';
  private tokenUrl = `${this.oauthBase}/oauth2/token`;
  private authUrl = `${this.oauthBase}/oauth2/auth`;

  private clientId = process.env.SWAN_CLIENT_ID!;
  private clientSecret = process.env.SWAN_CLIENT_SECRET!;
  private redirectUri = process.env.SWAN_REDIRECT_URI!;

  // ---- PROJECT TOKEN (client_credentials) ----
  async getProjectToken(): Promise<ProjectToken> {
    const now = Date.now();
    if (this.cachedProject && this.cachedProject.expAt > now + 5000)
      return this.cachedProject.token;

    const form = new URLSearchParams({
      client_id: this.clientId,
      client_secret: this.clientSecret,
      grant_type: 'client_credentials',
    });
    const { data } = await axios.post<ProjectToken>(this.tokenUrl, form);
    console.log(data);
    this.cachedProject = { token: data, expAt: now + data.expires_in * 1000 };
    return data;
  }

  // ---- USER AUTH URL (authorization_code) ----
  getUserAuthUrl(state: string, scopes = ['openid', 'offline']): string {
    const params = new URLSearchParams({
      client_id: this.clientId,
      response_type: 'code',
      redirect_uri: this.redirectUri,
      scope: scopes.join(' '),
      state,
    });
    return `${this.authUrl}?${params.toString()}`;
  }

  // ---- EXCHANGE CODE → USER TOKEN ----
  async exchangeCode(code: string): Promise<UserToken> {
    const form = new URLSearchParams({
      client_id: this.clientId,
      client_secret: this.clientSecret,
      grant_type: 'authorization_code',
      code,
      redirect_uri: this.redirectUri,
    });
    const { data } = await axios.post<UserToken>(this.tokenUrl, form);
    return data;
  }

  // ---- REFRESH USER TOKEN ----
  async refreshUserToken(refreshToken: string): Promise<UserToken> {
    const form = new URLSearchParams({
      client_id: this.clientId,
      client_secret: this.clientSecret,
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    });
    const { data } = await axios.post<UserToken>(this.tokenUrl, form);
    return data;
  }
}
