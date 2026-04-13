/** GET /api/auth/me */
export interface AuthUserDto {
  id: number
  name: string
  email: string
  profileImageUrl: string
  provider: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterRequest {
  email: string
  password: string
  name: string
}
