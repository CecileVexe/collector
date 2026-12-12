export interface Notification {
  id: string;
  articleId: string;
  oldPrice: number;
  newPrice: number;
  emailSent: boolean;
  createdAt: string;
}

export interface Preferences {
  emailEnabled: boolean;
}
