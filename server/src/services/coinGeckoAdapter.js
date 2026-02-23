const axios = require('axios');

const BASE_URL = 'https://api.coingecko.com/api/v3';

const fetchCryptoList = async (page = 1, limit = 20) => {
  const response = await axios.get(`${BASE_URL}/coins/markets`, {
    params: {
      vs_currency: 'usd',
      order: 'market_cap_desc',
      per_page: limit,
      page: page,
      sparkline: false,
    },
  });

  return response.data.map((coin) => ({
    symbol: coin.symbol.toUpperCase(),
    name: coin.name,
    price: coin.current_price,
    change_24h: coin.price_change_percentage_24h,
    market_cap: coin.market_cap,
    volume_24h: coin.total_volume,
    image: coin.image,
    market_type: 'crypto',
  }));
};

