const { app, BrowserWindow } = require('electron')
const path = require('node:path')

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const failures = []

function check(condition, message) {
  if (!condition) failures.push(message)
}

function localDateKey(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

app.disableHardwareAcceleration()

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 1440,
    height: 920,
    show: false,
    frame: false,
    paintWhenInitiallyHidden: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: false }
  })

  const consoleErrors = []
  win.webContents.on('console-message', (_event, level, message) => {
    if (level >= 2 && !message.includes('Electron Security Warning')) consoleErrors.push(message)
  })

  await win.loadFile(path.join(process.cwd(), 'out', 'renderer', 'renderer', 'index.html'))
  await wait(1400)
  await win.webContents.executeJavaScript('localStorage.clear()')
  await win.webContents.reload()
  await wait(1400)

  await win.webContents.executeJavaScript(`document.querySelector('.schedule-card').click()`)
  await wait(800)
  check(await win.webContents.executeJavaScript(`document.querySelector('.detail-title-row h1')?.textContent === '我的课表'`), '课表详情页未打开')
  check(await win.webContents.executeJavaScript(`document.querySelectorAll('.schedule-table tbody tr').length === 11`), '课表不是 11 行')
  check(await win.webContents.executeJavaScript(`document.querySelectorAll('.schedule-table thead th').length === 8`), '课表不是 7 天加节次列')

  await win.webContents.executeJavaScript(`Array.from(document.querySelectorAll('.detail-actions button')).find((el) => el.textContent.includes('添加课程'))?.click()`)
  await wait(250)
  check(await win.webContents.executeJavaScript(`document.querySelector('.modal-header h2')?.textContent === '添加课程'`), '添加课程弹窗未打开')
  await win.webContents.executeJavaScript(`(() => {
    const input = document.querySelector('.form-field input[placeholder*="高等数学"]')
    const setInput = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
    setInput.call(input, '自动化验收课程')
    input.dispatchEvent(new Event('input', { bubbles: true }))
    const select = Array.from(document.querySelectorAll('.form-field select')).find((el) => el.options.length === 11)
    const setSelect = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set
    setSelect.call(select, '11')
    select.dispatchEvent(new Event('change', { bubbles: true }))
    Array.from(document.querySelectorAll('.modal-footer button')).find((el) => el.textContent.includes('保存课程')).click()
  })()`)
  await wait(350)
  check(await win.webContents.executeJavaScript(`Array.from(document.querySelectorAll('.course-cell strong')).some((el) => el.textContent === '自动化验收课程')`), '新增课程未显示在课表')
  await win.webContents.executeJavaScript(`document.querySelector('.back-button').click()`)
  await wait(700)

  await win.webContents.executeJavaScript(`document.querySelector('.todo-card').click()`)
  await wait(800)
  check(await win.webContents.executeJavaScript(`document.querySelector('.detail-title-row h1')?.textContent === '待办事项'`), '待办详情页未打开')
  await win.webContents.executeJavaScript(`Array.from(document.querySelectorAll('.detail-actions button')).find((el) => el.textContent.includes('新增待办'))?.click()`)
  await wait(250)
  check(await win.webContents.executeJavaScript(`document.querySelector('.modal-header h2')?.textContent === '新增待办'`), '新增待办弹窗未打开')
  await win.webContents.executeJavaScript(`(() => {
    const input = document.querySelector('.form-field input[placeholder*="课程设计"]')
    const setInput = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
    setInput.call(input, '自动化验收任务')
    input.dispatchEvent(new Event('input', { bubbles: true }))
    const date = document.querySelector('input[type="date"]')
    setInput.call(date, ${JSON.stringify(localDateKey(new Date()))})
    date.dispatchEvent(new Event('input', { bubbles: true }))
    Array.from(document.querySelectorAll('.modal-footer button')).find((el) => el.textContent.includes('保存待办')).click()
  })()`)
  await wait(350)
  check(await win.webContents.executeJavaScript(`Array.from(document.querySelectorAll('.todo-item h3')).some((el) => el.textContent === '自动化验收任务')`), '新增待办未显示在列表')
  await win.webContents.executeJavaScript(`document.querySelector('.back-button').click()`)
  await wait(700)

  await win.webContents.executeJavaScript(`document.querySelector('.notes-card').click()`)
  await wait(800)
  check(await win.webContents.executeJavaScript(`document.querySelector('.detail-title-row h1')?.textContent === '学习笔记'`), '笔记详情页未打开')
  await win.webContents.executeJavaScript(`Array.from(document.querySelectorAll('.detail-actions button')).find((el) => el.textContent.includes('新建笔记'))?.click()`)
  await wait(250)
  await win.webContents.executeJavaScript(`(() => {
    const input = document.querySelector('.note-title-input')
    const setInput = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
    setInput.call(input, '自动化验收笔记')
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })()`)
  await wait(1150)
  check(await win.webContents.executeJavaScript(`Array.from(document.querySelectorAll('.note-list-main strong')).some((el) => el.textContent === '自动化验收笔记')`), '笔记标题未保存到列表')
  check(await win.webContents.executeJavaScript(`Boolean(document.querySelector('.note-prose'))`), '富文本编辑器未加载')
  await win.webContents.executeJavaScript(`document.querySelector('.back-button').click()`)
  await wait(700)

  await win.webContents.executeJavaScript(`document.querySelector('.today-card').click()`)
  await wait(800)
  check(await win.webContents.executeJavaScript(`document.querySelector('.detail-title-row h1')?.textContent === '今日视图'`), '今日视图未打开')
  check(await win.webContents.executeJavaScript(`Array.from(document.querySelectorAll('.timeline-card h3')).some((el) => el.textContent === '自动化验收课程')`), '今日视图未同步新增课程')
  check(await win.webContents.executeJavaScript(`Array.from(document.querySelectorAll('.today-detail-task h3')).some((el) => el.textContent === '自动化验收任务')`), '今日视图未同步今日待办')
  check(await win.webContents.executeJavaScript(`getComputedStyle(document.querySelector('.detail-reveal-layer')).animationName === 'revealCardPage'`), '卡片放大过渡动画未应用')

  check(consoleErrors.length === 0, `运行时控制台错误：${consoleErrors.join(' | ')}`)
  console.log(JSON.stringify({ passed: failures.length === 0, failures, consoleErrors }, null, 2))
  app.exit(failures.length === 0 ? 0 : 1)
}).catch((error) => {
  console.error(error)
  app.exit(1)
})
