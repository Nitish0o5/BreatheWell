import { fetch } from 'expo/fetch';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { API_URL, ApiError, getAuthToken } from '@/api/client';

const FILE_NAME = 'breathewell-progress-report.csv';

/**
 * Downloads the patient's CSV report into the app cache and opens the share sheet.
 * The file contains health data: any earlier export is deleted first, and it lives only in the
 * app's private cache (never external storage). Not deleted right after sharing because the
 * receiving app may still be reading it.
 */
export async function exportProgressCsv(): Promise<void> {
  const token = getAuthToken();
  if (!token) throw new ApiError('Please sign in again.', 401);

  const file = new File(Paths.cache, FILE_NAME);
  if (file.exists) file.delete();

  let response;
  try {
    response = await fetch(`${API_URL}/api/progress/export`, { headers: { Authorization: `Bearer ${token}` } });
  } catch {
    throw new ApiError('Could not reach the server. Check your connection.', 0);
  }
  if (!response.ok) throw new ApiError('Failed to export the report.', response.status);
  file.write(await response.bytes());

  if (!(await Sharing.isAvailableAsync())) throw new ApiError('Sharing is not available on this device.', 0);
  await Sharing.shareAsync(file.uri, {
    mimeType: 'text/csv',
    dialogTitle: 'Share progress report',
    UTI: 'public.comma-separated-values-text',
  });
}

/** Remove any exported report (call on sign-out). */
export function clearExportedCsv(): void {
  try {
    const file = new File(Paths.cache, FILE_NAME);
    if (file.exists) file.delete();
  } catch {
    // best effort
  }
}
