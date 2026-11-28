import { startTransition, useEffect, useState } from 'react'
import './Studio.css'

type TreeNode = {
  name: string
  path: string
  type: 'file' | 'dir'
  children?: TreeNode[]
}

type WorkspaceInfo = {
  name: string
  hostname: string
  cwd: string
  node: string
  platform: string
  arch: string
  sandbox: string
  startedAt: string
  layers: { id: string; title: string; detail: string }[]
}

type Recipe = { id: string; label: string; command: string }

type BuildResult = {
  ok: boolean
  recipe: string
  durationMs: number
  stdout: string
  stderr: string
  artifactPreview?: string | null
}

type Pane = 'code' | 'compile' | 'work'

const SAMPLE_MAIN = `/** Stratus sandbox — sample mode (no live API). */
export function greet(name: string): string {
  return \`Hello from Stratus, \${name}!\`
}

console.log(greet('cloud engineer'))
`

const SAMPLE = {
  tree: [
    {
      name: 'README.md',
      path: 'README.md',
      type: 'file' as const,
    },
    {
      name: 'src',
      path: 'src',
      type: 'dir' as const,
      children: [
        { name: 'main.ts', path: 'src/main.ts', type: 'file' as const },
      ],
    },
  ],
  files: {
    'README.md':
      '# Stratus Sandbox\n\nSample mode: connect a live cloud VM API for real edit/compile.\n',
    'src/main.ts': SAMPLE_MAIN,
  } as Record<string, string>,
  workspace: {
    name: 'Stratus Cloud Workspace',
    hostname: 'sample-cloud',
    cwd: '/cloud/stratus',
    node: 'v22',
    platform: 'linux',
    arch: 'x64',
    sandbox: '/cloud/stratus/sandbox',
    startedAt: new Date().toISOString(),
    layers: [
      {
        id: 'code',
        title: '代码区',
        detail: 'sandbox/ 源码（示例数据）',
      },
      {
        id: 'compile',
        title: '编译环境',
        detail: '云 VM 上的 Node / esbuild（需 live API）',
      },
      {
        id: 'work',
        title: '工作环境',
        detail: 'Cursor Cloud Agent 会话',
      },
    ],
  } satisfies WorkspaceInfo,
  recipes: [
    {
      id: 'typescript',
      label: 'TypeScript → JS',
      command: 'npx esbuild src/main.ts --bundle --outfile=dist/main.js',
    },
    {
      id: 'check',
      label: '语法检查',
      command: 'npx esbuild src/main.ts --bundle --outfile=/dev/null',
    },
  ],
}

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'content-type': 'application/json', ...(init?.headers || {}) },
    ...init,
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || res.statusText)
  return data as T
}

function FileTree({
  nodes,
  active,
  onOpen,
  depth = 0,
}: {
  nodes: TreeNode[]
  active: string
  onOpen: (path: string) => void
  depth?: number
}) {
  return (
    <ul className="tree" style={{ ['--depth' as string]: depth }}>
      {nodes.map((node) => (
        <li key={node.path}>
          {node.type === 'dir' ? (
            <>
              <div className="tree__dir">{node.name}/</div>
              {node.children && (
                <FileTree
                  nodes={node.children}
                  active={active}
                  onOpen={onOpen}
                  depth={depth + 1}
                />
              )}
            </>
          ) : (
            <button
              type="button"
              className={`tree__file ${active === node.path ? 'is-active' : ''}`}
              onClick={() => onOpen(node.path)}
            >
              {node.name}
            </button>
          )}
        </li>
      ))}
    </ul>
  )
}

export default function Studio() {
  const [pane, setPane] = useState<Pane>('code')
  const [tree, setTree] = useState<TreeNode[]>([])
  const [path, setPath] = useState('src/main.ts')
  const [content, setContent] = useState('')
  const [dirty, setDirty] = useState(false)
  const [status, setStatus] = useState('加载中…')
  const [workspace, setWorkspace] = useState<WorkspaceInfo | null>(null)
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [recipe, setRecipe] = useState('typescript')
  const [building, setBuilding] = useState(false)
  const [build, setBuild] = useState<BuildResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [live, setLive] = useState(true)
  const [localFiles, setLocalFiles] = useState<Record<string, string>>(SAMPLE.files)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const [files, ws, builds] = await Promise.all([
          api<{ tree: TreeNode[] }>('/api/files'),
          api<WorkspaceInfo>('/api/workspace'),
          api<{ recipes: Recipe[] }>('/api/builds'),
        ])
        if (cancelled) return
        setLive(true)
        setTree(files.tree)
        setWorkspace(ws)
        setRecipes(builds.recipes)
        if (builds.recipes[0]) setRecipe(builds.recipes[0].id)
        const file = await api<{ content: string }>(
          `/api/file?path=${encodeURIComponent('src/main.ts')}`,
        )
        if (cancelled) return
        setContent(file.content)
        setStatus('已连接云端沙箱')
      } catch {
        if (cancelled) return
        setLive(false)
        setTree(SAMPLE.tree)
        setWorkspace(SAMPLE.workspace)
        setRecipes(SAMPLE.recipes)
        setRecipe(SAMPLE.recipes[0].id)
        setContent(SAMPLE.files['src/main.ts'])
        setLocalFiles(SAMPLE.files)
        setStatus('示例模式 · 启动云 API 可实编')
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  async function openFile(next: string) {
    try {
      setStatus(`打开 ${next}`)
      if (!live) {
        startTransition(() => {
          setPath(next)
          setContent(localFiles[next] ?? '')
          setDirty(false)
          setPane('code')
          setStatus(`已打开 ${next}（示例）`)
        })
        return
      }
      const file = await api<{ content: string }>(
        `/api/file?path=${encodeURIComponent(next)}`,
      )
      startTransition(() => {
        setPath(next)
        setContent(file.content)
        setDirty(false)
        setPane('code')
        setStatus(`已打开 ${next}`)
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  async function saveFile() {
    try {
      if (!live) {
        setLocalFiles((prev) => ({ ...prev, [path]: content }))
        setDirty(false)
        setStatus(`已保存 ${path}（会话内示例）`)
        return
      }
      await api('/api/file', {
        method: 'PUT',
        body: JSON.stringify({ path, content }),
      })
      setDirty(false)
      setStatus(`已保存 ${path}`)
      const files = await api<{ tree: TreeNode[] }>('/api/files')
      setTree(files.tree)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  async function runBuild() {
    setBuilding(true)
    setError(null)
    setStatus(`编译中 · ${recipe}`)
    try {
      if (dirty) await saveFile()
      if (!live) {
        const started = Date.now()
        await new Promise((r) => setTimeout(r, 450))
        const data: BuildResult = {
          ok: true,
          recipe,
          durationMs: Date.now() - started,
          stdout: '',
          stderr: 'sample mode · simulated esbuild\n  dist/main.js  1.1kb\n',
          artifactPreview:
            '// sample artifact\nconsole.log("Hello from Stratus, cloud engineer!");\n',
        }
        setBuild(data)
        setPane('compile')
        setStatus(`示例编译完成 · ${data.durationMs}ms`)
        return
      }
      const res = await fetch('/api/build', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ recipe }),
      })
      const data = (await res.json()) as BuildResult
      setBuild(data)
      setPane('compile')
      setStatus(data.ok ? `编译成功 · ${data.durationMs}ms` : '编译失败')
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setStatus('编译请求失败')
    } finally {
      setBuilding(false)
    }
  }

  return (
    <div className="studio">
      <header className="studio__top">
        <a className="studio__brand" href="#home">
          Stratus
        </a>
        <nav className="studio__tabs" aria-label="工作台分区">
          {(
            [
              ['code', '代码区'],
              ['compile', '编译环境'],
              ['work', '工作环境'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`studio__tab ${pane === id ? 'is-active' : ''}`}
              onClick={() => setPane(id)}
            >
              {label}
            </button>
          ))}
        </nav>
        <div className="studio__meta">{status}</div>
      </header>

      {error && (
        <div className="studio__error" role="alert">
          {error}
          <button type="button" onClick={() => setError(null)}>
            关闭
          </button>
        </div>
      )}

      <div className="studio__body">
        <aside className="studio__side">
          <div className="studio__side-label">sandbox/</div>
          <FileTree nodes={tree} active={path} onOpen={openFile} />
        </aside>

        <section className="studio__main" aria-live="polite">
          {pane === 'code' && (
            <div className="pane pane--code">
              <div className="pane__toolbar">
                <div>
                  <strong>{path}</strong>
                  {dirty ? <span className="pill">未保存</span> : null}
                </div>
                <div className="pane__actions">
                  <button type="button" className="chip" onClick={saveFile} disabled={!dirty}>
                    保存到云端
                  </button>
                  <button type="button" className="chip chip--accent" onClick={runBuild} disabled={building}>
                    {building ? '编译中…' : '保存并编译'}
                  </button>
                </div>
              </div>
              <textarea
                className="editor"
                spellCheck={false}
                value={content}
                onChange={(e) => {
                  setContent(e.target.value)
                  setDirty(true)
                }}
                aria-label="源码编辑器"
              />
            </div>
          )}

          {pane === 'compile' && (
            <div className="pane pane--compile">
              <div className="pane__toolbar">
                <div>
                  <strong>编译配方</strong>
                  <p className="pane__hint">在同一云 VM 上执行预置工具链，不接受任意 shell。</p>
                </div>
                <div className="pane__actions">
                  <select
                    value={recipe}
                    onChange={(e) => setRecipe(e.target.value)}
                    aria-label="选择编译配方"
                  >
                    {recipes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="chip chip--accent"
                    onClick={runBuild}
                    disabled={building}
                  >
                    {building ? '运行中…' : '运行编译'}
                  </button>
                </div>
              </div>
              <div className="compile-grid">
                <article className="panel">
                  <h3>命令</h3>
                  <pre>
                    {recipes.find((r) => r.id === recipe)?.command || '—'}
                  </pre>
                </article>
                <article className="panel">
                  <h3>输出</h3>
                  <pre>
                    {build
                      ? [
                          build.ok ? '✓ ok' : '✗ failed',
                          `recipe: ${build.recipe}`,
                          `duration: ${build.durationMs}ms`,
                          '',
                          build.stdout,
                          build.stderr,
                        ]
                          .filter(Boolean)
                          .join('\n')
                      : '尚未运行。选择配方后点击运行编译。'}
                  </pre>
                </article>
                <article className="panel panel--wide">
                  <h3>产物预览</h3>
                  <pre>{build?.artifactPreview || '编译成功后显示 dist/main.js 片段。'}</pre>
                </article>
              </div>
            </div>
          )}

          {pane === 'work' && (
            <div className="pane pane--work">
              <div className="pane__toolbar">
                <div>
                  <strong>工作环境</strong>
                  <p className="pane__hint">当前云会话的主机与三层运行时信息。</p>
                </div>
              </div>
              {workspace ? (
                <div className="work-grid">
                  <article className="panel">
                    <h3>{workspace.name}</h3>
                    <dl className="facts">
                      <div>
                        <dt>主机</dt>
                        <dd>{workspace.hostname}</dd>
                      </div>
                      <div>
                        <dt>Node</dt>
                        <dd>{workspace.node}</dd>
                      </div>
                      <div>
                        <dt>平台</dt>
                        <dd>
                          {workspace.platform}/{workspace.arch}
                        </dd>
                      </div>
                      <div>
                        <dt>工作目录</dt>
                        <dd>{workspace.cwd}</dd>
                      </div>
                      <div>
                        <dt>沙箱</dt>
                        <dd>{workspace.sandbox}</dd>
                      </div>
                      <div>
                        <dt>探测时间</dt>
                        <dd>
                          {new Date(workspace.startedAt).toLocaleString('zh-CN', {
                            timeZone: 'Asia/Shanghai',
                          })}{' '}
                          (Asia/Shanghai)
                        </dd>
                      </div>
                    </dl>
                  </article>
                  <article className="panel">
                    <h3>同机三层</h3>
                    <ul className="layers">
                      {workspace.layers.map((layer) => (
                        <li key={layer.id}>
                          <strong>{layer.title}</strong>
                          <span>{layer.detail}</span>
                        </li>
                      ))}
                    </ul>
                  </article>
                </div>
              ) : (
                <p className="pane__hint">正在读取工作环境…</p>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
