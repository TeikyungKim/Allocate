import auth from '@react-native-firebase/auth';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { deleteCloudData } from './firestoreSync';

/** Google 로그인 창을 열어 ID 토큰을 받는다. 취소하면 code가 SIGN_IN_CANCELLED인 오류를 던진다. */
export async function requestGoogleIdToken(): Promise<string> {
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const response = await GoogleSignin.signIn();
  if (response.type === 'cancelled') {
    const err: any = new Error('Sign-In cancelled');
    err.code = 'SIGN_IN_CANCELLED';
    throw err;
  }
  if (!response.data?.idToken) {
    throw new Error('Google Sign-In failed: idToken을 받지 못했습니다.');
  }
  return response.data.idToken;
}

/**
 * 계정과 클라우드에 백업한 데이터를 영구 삭제한다. 기기에 저장된 데이터는 건드리지 않는다.
 *
 * Firebase는 로그인한 지 오래된 계정의 삭제를 거부하므로 먼저 본인 확인을 다시 한다.
 * 계정을 먼저 지우면 백업을 지울 권한이 사라지므로 백업, 계정 순서로 지운다.
 */
export async function deleteAccountAndCloudData(): Promise<void> {
  const user = auth().currentUser;
  if (!user) throw new Error('로그인 상태가 아닙니다.');

  const idToken = await requestGoogleIdToken();
  try {
    await user.reauthenticateWithCredential(auth.GoogleAuthProvider.credential(idToken));
  } catch (e: any) {
    // 다른 계정을 골랐다면 선택을 지워야 다음 시도에서 계정 선택 창이 다시 나온다.
    if (e?.code === 'auth/user-mismatch') {
      try { await GoogleSignin.signOut(); } catch { /* ignore */ }
    }
    throw e;
  }

  await deleteCloudData(user.uid);
  await user.delete();
  try { await GoogleSignin.revokeAccess(); } catch { /* 계정은 이미 삭제됨 */ }
}
