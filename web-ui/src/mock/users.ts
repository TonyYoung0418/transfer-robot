import type { UserAccount } from '@/types/auth'

/** 操作员与管理员权限相同，密码均为 admin；普通用户密码为 user */
export const USER_ACCOUNTS: UserAccount[] = [
  { username: 'admin', password: 'admin', role: 'admin', displayName: '管理员' },
  { username: 'operator', password: 'admin', role: 'admin', displayName: '操作员' },
  { username: 'user', password: 'user', role: 'user', displayName: '用户' },
]
