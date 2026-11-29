const CURRENCY_LIST = ["USD", "EUR", "RUB"] as const;
type CurrencyCode = (typeof CURRENCY_LIST)[number];
const CURRENCY_SIGNS = { USD: "$", EUR: "€", RUB: "₽" };
const CURRENCY_ICONS = { USD: "currency-usd.svg", EUR: "currency-eur.svg", RUB: "currency-rub.svg" };

function currentCurrency(): CurrencyCode {
  const stored = localStorage.getItem("currency");
  return CURRENCY_LIST.find((code) => code === stored) ?? CURRENCY_LIST[0];
}

function nextCurrency() {
  const index = CURRENCY_LIST.indexOf(currentCurrency());
  return CURRENCY_LIST[(index + 1) % CURRENCY_LIST.length];
}

function currencyQuery() {
  return "currency=" + currentCurrency();
}

function currencyAmount(amount: string | number) {
  const code = currentCurrency();
  if (code === "USD") {
    return CURRENCY_SIGNS[code] + " " + amount;
  }
  return amount + " " + CURRENCY_SIGNS[code];
}

function compactMoney(value: number) {
  const number = Number(value);
  const absolute = Math.abs(number);
  if (absolute >= 1000000000) {
    return (number / 1000000000).toFixed(1) + "b";
  }
  if (absolute >= 1000000) {
    return (number / 1000000).toFixed(1) + "m";
  }
  if (absolute >= 1000) {
    return (number / 1000).toFixed(1) + "k";
  }
  return String(Math.round(number));
}

function currencyMoney(value: number | string | null | undefined) {
  if (value === null || value === undefined) {
    return "N/A";
  }
  const number = Number(value);
  const minus = number < 0 ? "-" : "";
  return minus + currencyAmount(compactMoney(Math.abs(number)));
}
