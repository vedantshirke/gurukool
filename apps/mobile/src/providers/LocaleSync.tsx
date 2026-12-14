/** Applies the signed-in tutor's app language (G31) to i18n whenever it loads or changes. */
import { useEffect } from 'react';

import { useTutor } from '@/features/shared/hooks/useCore';
import i18n, { SUPPORTED } from '@/i18n';

export function LocaleSync() {
  const locale = useTutor().data?.locale;
  useEffect(() => {
    if (locale && (SUPPORTED as readonly string[]).includes(locale) && i18n.language !== locale) void i18n.changeLanguage(locale);
  }, [locale]);
  return null;
}
