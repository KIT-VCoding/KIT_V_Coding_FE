/**
 * 로그인·회원가입으로 보호할 라우트 사용 여부.
 * `false`면 메인 화면 등에 바로 진입합니다.
 *
 * 끄려면 `DEFAULT_AUTH_REQUIRED`를 `false`로 바꾸거나
 * `.env`에 `VITE_AUTH_REQUIRED=false` 를 넣은 뒤 dev 서버를 재시작하세요.
 */
const DEFAULT_AUTH_REQUIRED = true

const raw = import.meta.env.VITE_AUTH_REQUIRED?.trim().toLowerCase()

export const AUTH_REQUIRED: boolean =
  raw === 'true' || raw === '1'
    ? true
    : raw === 'false' || raw === '0'
      ? false
      : DEFAULT_AUTH_REQUIRED
