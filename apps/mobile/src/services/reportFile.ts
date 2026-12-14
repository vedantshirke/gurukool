/**
 * Writes the monthly report as a CSV file and opens the share sheet (G13, spec 006). expo-file-system and
 * expo-sharing are both in Expo Go; they're imported lazily so nothing loads until the tutor taps Download.
 */
export const reportFile = {
  async share(fileName: string, csv: string, dialogTitle: string): Promise<void> {
    const [{ File, Paths }, Sharing] = await Promise.all([import('expo-file-system'), import('expo-sharing')]);
    const file = new File(Paths.cache, fileName);
    if (file.exists) file.delete();
    file.create();
    await file.write(csv);
    await Sharing.shareAsync(file.uri, { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text', dialogTitle });
  },
};
