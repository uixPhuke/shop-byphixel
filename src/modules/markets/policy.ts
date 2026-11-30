export const indiaLaunchMarket = {
  code: 'IN',
  name: 'India',
  currency: 'INR',
  countries: ['IN'],
} as const;

export function isIndiaLaunchMarket(market: { code: string; currency: string; countries: string[] }) {
  return market.code === indiaLaunchMarket.code
    && market.currency === indiaLaunchMarket.currency
    && market.countries.length === 1
    && market.countries[0] === 'IN';
}
