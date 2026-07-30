export type UserRole = 'admin' | 'operator' | 'user'

export interface UserAccount {
  username: string
  password: string
  role: UserRole
  displayName: string
}

export interface AuthUser {
  username: string
  role: UserRole
  displayName: string
}
