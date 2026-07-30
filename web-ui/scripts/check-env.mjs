import { execSync } from 'node:child_process'

const MIN_NODE = [20, 19]
const ALT_NODE = [22, 12]

function parseVersion(raw) {
  return raw.replace(/^v/, '').split('.').map((part) => Number(part))
}

function isVersionAtLeast(current, required) {
  for (let i = 0; i < required.length; i += 1) {
    const left = current[i] ?? 0
    const right = required[i] ?? 0
    if (left > right) return true
    if (left < right) return false
  }
  return true
}

function readVersion(command) {
  return execSync(command, { encoding: 'utf8' }).trim()
}

const nodeVersion = parseVersion(readVersion('node -v'))
const npmVersion = parseVersion(readVersion('npm -v'))

const nodeOk =
  isVersionAtLeast(nodeVersion, MIN_NODE) || isVersionAtLeast(nodeVersion, ALT_NODE)

if (!nodeOk) {
  console.error(
    `[env] Node.js 版本不满足要求：当前 v${nodeVersion.join('.')}，需要 >= 20.19 或 >= 22.12`,
  )
  console.error('[env] 请使用 nvm / fnm 切换到项目根目录 .nvmrc 中指定的版本后重试。')
  process.exit(1)
}

console.log(`[env] Node.js v${nodeVersion.join('.')} / npm v${npmVersion.join('.')} 检查通过`)
