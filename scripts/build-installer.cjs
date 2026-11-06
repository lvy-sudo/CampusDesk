const { spawnSync } = require('node:child_process')
const { copyFileSync, existsSync } = require('node:fs')
const path = require('node:path')

const root = path.resolve(__dirname, '..')
const packageJson = require(path.join(root, 'package.json'))
const version = packageJson.version
const sourceDir = path.join(root, 'release', 'win-unpacked')
const executable = path.join(sourceDir, 'CampusDesk.exe')
const icon = path.join(root, 'assets', 'icons', 'campusdesk.ico')
const nsisDir = path.join(root, 'node_modules', '@nsis-u', 'makensis')
const makensis = path.join(nsisDir, 'Bin', 'makensis.exe')
const script = path.join(__dirname, 'installer.nsi')
const output = path.join(root, 'release', `CampusDesk-Setup-${version}.exe`)

async function main() {
  for (const required of [executable, icon, makensis, script]) {
    if (!existsSync(required)) {
      throw new Error(`Missing required packaging file: ${required}`)
    }
  }

  copyFileSync(icon, path.join(sourceDir, 'campusdesk.ico'))

  const { rcedit } = await import('rcedit')
  await rcedit(executable, {
    icon,
    'file-version': `${version}.0`,
    'product-version': version,
    'requested-execution-level': 'asInvoker',
    'version-string': {
      CompanyName: 'CampusDesk',
      FileDescription: 'CampusDesk 校园工作台',
      ProductName: 'CampusDesk',
      LegalCopyright: 'Copyright © 2026 CampusDesk',
      OriginalFilename: 'CampusDesk.exe'
    }
  })

  const result = spawnSync(
    makensis,
    [
      '/V2',
      '/INPUTCHARSET',
      'UTF8',
      `/DAPP_VERSION=${version}`,
      `/DSOURCE_DIR=${sourceDir.replaceAll('\\', '/')}`,
      `/DOUTPUT_FILE=${output.replaceAll('\\', '/')}`,
      `/DICON_FILE=${icon.replaceAll('\\', '/')}`,
      script
    ],
    {
      cwd: root,
      env: { ...process.env, NSISDIR: nsisDir },
      stdio: 'inherit'
    }
  )

  if (result.status !== 0) {
    throw new Error(`makensis failed with exit code ${result.status ?? 'unknown'}`)
  }

  console.log(`Installer created: ${output}`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
