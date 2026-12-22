import { eachNight, isWeekendNight, nightsBetween } from "./dates";
import type { Quote, Room, SeasonalRate } from "./types";

export function quoteStay(room: Room, seasonal: SeasonalRate[], checkIn: string, checkOut: string): Quote {
  const nights = eachNight(checkIn, checkOut);
  const nightlyLines = nights.map((date) => {
    const season = seasonal.find((rate) => date >= rate.start_date && date <= rate.end_date);
    const weekend = isWeekendNight(date);
    const rate = season
      ? weekend
        ? season.weekend_rate
        : season.nightly_rate
      : weekend
        ? room.weekend_rate
        : room.base_rate;
    return { date, rate, weekend, seasonal: Boolean(season) };
  });
  const nightlySubtotal = roundMoney(nightlyLines.reduce((sum, line) => sum + line.rate, 0));
  const nightCount = nightsBetween(checkIn, checkOut);
  let discountPercent = 0;
  if (nightCount >= 7) discountPercent = room.weekly_discount_percent;
  else if (nightCount >= room.stay_discount_nights) discountPercent = room.stay_discount_percent;
  const discountAmount = roundMoney(nightlySubtotal * (discountPercent / 100));
  const cleaningFee = room.cleaning_fee;
  const total = roundMoney(nightlySubtotal - discountAmount + cleaningFee);
  return {
    nights: nightCount,
    nightlyLines,
    nightlySubtotal,
    discountPercent,
    discountAmount,
    cleaningFee,
    total,
    minNights: room.min_nights,
  };
}

export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}
