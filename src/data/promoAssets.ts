import foodDrinksSpotlightImg from '../assets/images/food_drinks_spotlight_1798093418401.jpg';
import promoQrisImg from '../assets/images/promo_qris_cinema_1798093419474.jpg';
import promoWeekendImg from '../assets/images/promo_weekend_premiere_1798093418386.jpg';
import promoStudentImg from '../assets/images/promo_student_tuesday_1798093425050.jpg';
import promoGopayImg from '../assets/images/promo_gopay_midnight_1798093422214.jpg';
import { PromoImageKey } from '../types';

export const FOOD_DRINKS_SPOTLIGHT_IMAGE = foodDrinksSpotlightImg;

export const PROMO_BANNER_IMAGES: Record<PromoImageKey, string> = {
  qris: promoQrisImg,
  weekend: promoWeekendImg,
  student: promoStudentImg,
  gopay: promoGopayImg,
};

export function resolvePromoImage(imageKey: PromoImageKey, customImageUrl?: string): string {
  const trimmed = customImageUrl?.trim();
  if (trimmed) return trimmed;
  return PROMO_BANNER_IMAGES[imageKey] || promoQrisImg;
}
