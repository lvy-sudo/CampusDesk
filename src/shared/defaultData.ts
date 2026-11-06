import type { AppData, Course, PeriodTime } from './types'

const periodTimes: PeriodTime[] = [
  { period: 1, start: '08:00', end: '08:45' },
  { period: 2, start: '08:55', end: '09:40' },
  { period: 3, start: '10:00', end: '10:45' },
  { period: 4, start: '10:55', end: '11:40' },
  { period: 5, start: '14:00', end: '14:45' },
  { period: 6, start: '14:55', end: '15:40' },
  { period: 7, start: '16:00', end: '16:45' },
  { period: 8, start: '16:55', end: '17:40' },
  { period: 9, start: '19:00', end: '19:45' },
  { period: 10, start: '19:55', end: '20:40' },
  { period: 11, start: '20:50', end: '21:35' }
]

function localDateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function shiftDate(date: Date, amount: number): Date {
  const shifted = new Date(date)
  shifted.setDate(shifted.getDate() + amount)
  return shifted
}

function makeId(prefix: string, index: number): string {
  return `${prefix}-seed-${index}`
}

const weeklyCourses: Array<Omit<Course, 'id'>> = [
  { day: 0, period: 1, name: '高等数学', teacher: '陈老师', room: '博学楼 A201' },
  { day: 0, period: 3, name: '大学英语', teacher: '林老师', room: '文科楼 B305' },
  { day: 0, period: 7, name: '程序设计基础', teacher: '周老师', room: '实验楼 C102' },
  { day: 1, period: 1, name: '信号与系统', teacher: '王老师', room: '明德楼 301' },
  { day: 1, period: 5, name: '高等数学', teacher: '陈老师', room: '博学楼 A201' },
  { day: 1, period: 9, name: '英语听力', teacher: '林老师', room: '语音室 2' },
  { day: 2, period: 3, name: '数据结构', teacher: '周老师', room: '实验楼 C204' },
  { day: 2, period: 6, name: '体育', teacher: '赵老师', room: '东区操场' },
  { day: 3, period: 2, name: '线性代数', teacher: '刘老师', room: '博学楼 A106' },
  { day: 3, period: 5, name: '信号与系统', teacher: '王老师', room: '明德楼 301' },
  { day: 4, period: 4, name: '中国近现代史', teacher: '孙老师', room: '文科楼 B210' },
  { day: 4, period: 8, name: '程序设计基础', teacher: '周老师', room: '实验楼 C102' }
]

export function createDefaultData(now = new Date()): AppData {
  const current = new Date(now)
  current.setHours(0, 0, 0, 0)
  const todayKey = localDateKey(current)
  const yesterdayKey = localDateKey(shiftDate(current, -1))
  const inTwoDaysKey = localDateKey(shiftDate(current, 2))
  const inFourDaysKey = localDateKey(shiftDate(current, 4))
  const created = new Date(now).toISOString()

  return {
    version: 1,
    schedule: {
      periodTimes,
      courses: weeklyCourses.map((course, index) => ({
        ...course,
        id: makeId('course', index + 1)
      }))
    },
    todos: [
      {
        id: 'todo-seed-1',
        title: '归还图书馆书籍',
        description: '《信号与系统》和《高等数学》各一本，记得带校园卡。',
        dueDate: todayKey,
        completed: false,
        createdAt: created
      },
      {
        id: 'todo-seed-2',
        title: '提交课程设计选题',
        description: '把课程设计选题和小组名单整理后发给助教。',
        dueDate: yesterdayKey,
        completed: false,
        createdAt: created
      },
      {
        id: 'todo-seed-3',
        title: '英语听力精听',
        description: '完成 Unit 6 的两段精听，重点整理连读和弱读。',
        dueDate: inTwoDaysKey,
        completed: false,
        createdAt: created
      },
      {
        id: 'todo-seed-4',
        title: '整理高数错题',
        description: '回顾极限与连续章节的错题。',
        dueDate: inFourDaysKey,
        completed: true,
        createdAt: created
      }
    ],
    notes: [
      {
        id: 'note-seed-1',
        title: '信号与系统复习',
        content:
          '<h2>第三章 · 傅里叶变换</h2><p>重点理解时域与频域之间的对应关系，以及常用变换对。</p><ul><li>线性性质</li><li>时移与频移性质</li><li>卷积定理</li></ul><p><strong>复习方法：</strong>先默写变换对，再完成课后第 3、5、8 题。</p>',
        createdAt: created,
        updatedAt: created
      },
      {
        id: 'note-seed-2',
        title: '本周学习计划',
        content:
          '<h2>三件最重要的事</h2><ol><li>完成数据结构实验报告</li><li>准备英语听力测验</li><li>复习高等数学第三章</li></ol><p><em>每天留出 30 分钟复盘。</em></p>',
        createdAt: created,
        updatedAt: new Date(new Date(now).getTime() - 3_600_000).toISOString()
      }
    ]
  }
}
