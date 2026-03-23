export interface WatchlistItem {
    id: string;
    symbol: string;
    market_type: 'stock' | 'crypto';
    alert_price: number | null;
    created_at: string;
  }
  
  export interface WatchlistResponse {
    message: string;
    watchlist: WatchlistItem[];
  }
  
  export interface AddToWatchlistRequest {
    symbol: string;
    market_type: 'stock' | 'crypto';
    alert_price?: number;
  }