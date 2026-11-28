import { useEffect, useState } from 'react'
import './Landing.css'

export default function Landing() {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true))
    return () => cancelAnimationFrame(id)
  }, [])

  return (
    <div className={`landing ${ready ? 'is-ready' : ''}`}>
      <div className="landing__sky" aria-hidden="true">
        <div className="landing__band landing__band--a" />
        <div className="landing__band landing__band--b" />
        <div className="landing__horizon" />
        <div className="landing__grid" />
        <div className="landing__sun" />
      </div>

      <header className="landing__nav">
        <span className="landing__mark">Stratus</span>
        <a className="landing__nav-link" href="#studio">
          打开工作台
        </a>
      </header>

      <main className="landing__hero">
        <p className="landing__brand">Stratus</p>
        <h1 className="landing__title">代码、编译、工作，都在同一片云上。</h1>
        <p className="landing__lede">
          一个云端工程台：源码区、编译工具链与会话工作环境同机运行，打开即可写、编、验。
        </p>
        <div className="landing__cta">
          <a className="btn btn--primary" href="#studio">
            进入云端工作台
          </a>
          <a className="btn btn--ghost" href="#layers">
            看看三层结构
          </a>
        </div>
      </main>

      <section className="landing__layers" id="layers">
        <h2>三层同机</h2>
        <p className="landing__layers-lede">
          不是把本地工具搬到网页上贴标签，而是让代码磁盘、编译进程与工作会话共享同一云 VM。
        </p>
        <ol className="landing__list">
          <li>
            <strong>代码区</strong>
            <span>云端 sandbox 源码树，可直接读写。</span>
          </li>
          <li>
            <strong>编译环境</strong>
            <span>预置工具链，一键跑编译配方并看产物。</span>
          </li>
          <li>
            <strong>工作环境</strong>
            <span>会话主机、路径与运行时信息随时可见。</span>
          </li>
        </ol>
      </section>

      <footer className="landing__foot">
        <span>Stratus Cloud Workspace</span>
        <a href="#studio">开始</a>
      </footer>
    </div>
  )
}
