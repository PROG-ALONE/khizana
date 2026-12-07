/**
 * قرار المزامنة بين المحلي والسحابي — دالة نقية قابلة للاختبار.
 * لا تعتمد على DOM أو localStorage أو الشبكة.
 *
 * - 'remote': تبنّي نسخة السحابة.
 * - 'local' : رفع نسخة الجهاز.
 * - 'ask'   : كلاهما يحمل بيانات ولم تُزامَن هذه الجلسة بعد؛ يُسأل المستخدم.
 */
export type SyncDecision = 'remote' | 'local' | 'ask';

export interface SyncDecisionInput {
  /** لم تُزامَن هذه الجلسة بعد (لا updatedAt محفوظ). */
  neverSynced: boolean;
  /** تعديلات محلية لم تُرفع. */
  dirty: boolean;
  /** حالة الجهاز بلا بيانات مستخدم (محافظ/فئات افتراضية فقط). */
  localEmpty: boolean;
  /** السحابة بلا بيانات مستخدم. */
  remoteEmpty: boolean;
  remoteTime: number;
  localTime: number;
}

export function decideSync(input: SyncDecisionInput): SyncDecision {
  const { neverSynced, dirty, localEmpty, remoteEmpty, remoteTime, localTime } = input;

  if (neverSynced) {
    if (localEmpty) return 'remote';
    if (!remoteEmpty) return 'ask';
    return 'local';
  }
  if (dirty) return 'local';
  if (remoteTime > localTime) return 'remote';
  return 'local';
}
