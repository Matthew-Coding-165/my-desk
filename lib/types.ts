export interface StoredMicrosoftSettings {
  clientId: string;
  clientSecret: string;
  tenantId?: string;
  updatedAt: string;
}

export interface StoredDeskMicrosoft {
  email?: string;
  name?: string;
  tokens: {
    accessToken: string;
    refreshToken?: string;
    expiresAt: number;
    scope?: string;
  };
  connectedAt: string;
}

export interface StoreSettings {
  microsoft?: StoredMicrosoftSettings;
  /** The single Microsoft 365 account this app is connected to (Dad's). */
  deskMicrosoft?: StoredDeskMicrosoft;
}

export interface Store {
  settings: StoreSettings;
}
