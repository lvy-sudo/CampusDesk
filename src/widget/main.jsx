import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './style.css'

// 悬浮窗使用独立的轻量 React 入口，避免加载主窗口中不需要的组件。
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
