import * as Linking from 'expo-linking';
import type { Customer, LanguageCode } from '@/types/khaata';
import { formatINR } from '@/utils/format';

export function buildReminderMessage(
  customer: Customer,
  businessName: string,
  language: LanguageCode
): string {
  const firstName = customer.name.split(' ')[0];
  const amount = formatINR(customer.balance);

  if (language === 'gu') {
    return `નમસ્તે ${firstName}, ${businessName} તરફથી યાદ અપાવું છું કે તમારું ${amount} ઉધાર બાકી છે. કૃપા કરીને અનુકૂળતાએ ચૂકવણી કરશો. આભાર!`;
  }
  if (language === 'hi') {
    return `नमस्ते ${firstName}, ${businessName} की ओर से विनम्र याद दिलाना है कि आपका ${amount} उधार बाकी है। कृपया सुविधा अनुसार भुगतान करें। धन्यवाद!`;
  }
  return `Namaste ${firstName}, gentle reminder from ${businessName}: your pending Khaata balance is ${amount}. Please settle at your convenience. Thank you!`;
}

export async function openWhatsAppReminder(phone: string, message: string): Promise<boolean> {
  const digits = phone.replace(/[^\d]/g, '');
  const withCountry = digits.length === 10 ? `91${digits}` : digits;
  const encoded = encodeURIComponent(message);
  const url = `https://wa.me/${withCountry}?text=${encoded}`;
  const supported = await Linking.canOpenURL(url);
  if (!supported) {
    return false;
  }
  await Linking.openURL(url);
  return true;
}
