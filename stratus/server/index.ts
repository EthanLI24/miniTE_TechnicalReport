import cors from 'cors'
import express from 'express'
import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  access,
  mkdir,
  readdir,
  readFile,
  stat,
  writeFile,
} from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const sandboxRoot = path.resolve(root, 'sandbox')
const isProd = process.env.NODE_ENV === 'production'
const port = Number(process.env.PORT || 8787)

const BUILD_RECIPES: Record<
  string,
  { label: string; command: string; args: string[]; cwd: string }
> = {
  typescript: {
    label: 'TypeScript → JS',
    command: 'npx',
    args: [
      '--yes',
      'esbuild',
      'src/main.ts',
      '--bundle',
      '--platform=node',
      '--outfile=dist/main.js',
    ],
    cwd: sandboxRoot,
  },
  check: {
    label: '语法检查',
    command: 'npx',
    args: [
      '--yes',
      'esbuild',
      'src/main.ts',
      '--bundle',
      '--platform=node',
      '--outfile=/dev/null',
    ],
    cwd: sandboxRoot,
  },
}

function assertInsideSandbox(target: string) {
  const resolved = path.resolve(sandboxRoot, target)
  if (
    resolved !== sandboxRoot &&
    !resolved.startsWith(sandboxRoot + path.sep)
  ) {
    throw new Error('path_escape')
  }
  return resolved
}

async function ensureSandbox() {
  await mkdir(path.join(sandboxRoot, 'src'), { recursive: true })
  const mainTs = path.join(sandboxRoot, 'src', 'main.ts')
  try {
    await access(mainTs)
  } catch {
    await writeFile(
      mainTs,
      `/** Stratus sandbox — edit in the cloud code pane, then compile. */
export function greet(name: string): string {
  return \`Hello from Stratus, \${name}!\`
}

const who = process.env.STRATUS_USER ?? 'cloud engineer'
console.log(greet(who))
console.log('Compiled at', new Date().toISOString())
`,
      'utf8',
    )
  }

  const readme = path.join(sandboxRoot, 'README.md')
  try {
    await access(readme)
  } catch {
    await writeFile(
      readme,
      `# Stratus Sandbox

This folder is the **code area** living on the same cloud VM as the compile and work environment.

1. Edit \`src/main.ts\` in the studio
2. Run a compile recipe
3. Inspect build output under \`dist/\`
`,
      'utf8',
    )
  }
}

type TreeNode = {
  name: string
  path: string
  type: 'file' | 'dir'
  children?: TreeNode[]
}

async function walk(rel = ''): Promise<TreeNode[]> {
  const abs = assertInsideSandbox(rel)
  const entries = await readdir(abs, { withFileTypes: true })
  const nodes: TreeNode[] = []
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    if (
      entry.name === 'node_modules' ||
      entry.name === 'dist' ||
      entry.name.startsWith('.')
    ) {
      continue
    }
    const childRel = rel ? `${rel}/${entry.name}` : entry.name
    if (entry.isDirectory()) {
      nodes.push({
        name: entry.name,
        path: childRel,
        type: 'dir',
        children: await walk(childRel),
      })
    } else {
      nodes.push({ name: entry.name, path: childRel, type: 'file' })
    }
  }
  return nodes
}

async function createApp() {
  await ensureSandbox()
  const app = express()
  app.use(cors({ origin: true }))
  app.use(express.json({ limit: '1mb' }))

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'stratus',
      mode: isProd ? 'production' : 'development',
    })
  })

  app.get('/api/workspace', async (_req, res) => {
    res.json({
      name: 'Stratus Cloud Workspace',
      hostname: os.hostname(),
      cwd: process.cwd(),
      node: process.version,
      platform: process.platform,
      arch: process.arch,
      sandbox: sandboxRoot,
      startedAt: new Date().toISOString(),
      layers: [
        {
          id: 'code',
          title: '代码区',
          detail: 'sandbox/ 源码，云端持久于本次会话磁盘',
        },
        {
          id: 'compile',
          title: '编译环境',
          detail: '同一 VM 上的 Node / esbuild 工具链',
        },
        {
          id: 'work',
          title: '工作环境',
          detail: 'Cursor Cloud Agent / 本机 API 进程',
        },
      ],
      sample: process.env.STRATUS_SAMPLE === '1',
    })
  })

  app.get('/api/files', async (_req, res) => {
    try {
      const tree = await walk()
      res.json({ root: 'sandbox', tree })
    } catch (error) {
      res.status(500).json({ error: String(error) })
    }
  })

  app.get('/api/file', async (req, res) => {
    try {
      const rel = String(req.query.path || '')
      if (!rel) return res.status(400).json({ error: 'missing_path' })
      const abs = assertInsideSandbox(rel)
      const info = await stat(abs)
      if (!info.isFile()) return res.status(400).json({ error: 'not_a_file' })
      if (info.size > 512_000) return res.status(413).json({ error: 'too_large' })
      const content = await readFile(abs, 'utf8')
      const etag = createHash('sha1').update(content).digest('hex').slice(0, 12)
      res.json({ path: rel, content, etag, bytes: info.size })
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      res.status(message === 'path_escape' ? 400 : 404).json({ error: message })
    }
  })

  app.put('/api/file', async (req, res) => {
    try {
      const rel = String(req.body?.path || '')
      const content = String(req.body?.content ?? '')
      if (!rel) return res.status(400).json({ error: 'missing_path' })
      if (content.length > 512_000) {
        return res.status(413).json({ error: 'too_large' })
      }
      const abs = assertInsideSandbox(rel)
      await mkdir(path.dirname(abs), { recursive: true })
      await writeFile(abs, content, 'utf8')
      res.json({
        ok: true,
        path: rel,
        bytes: Buffer.byteLength(content, 'utf8'),
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      res.status(message === 'path_escape' ? 400 : 500).json({ error: message })
    }
  })

  app.get('/api/builds', (_req, res) => {
    res.json({
      recipes: Object.entries(BUILD_RECIPES).map(([id, recipe]) => ({
        id,
        label: recipe.label,
        command: [recipe.command, ...recipe.args].join(' '),
      })),
    })
  })

  app.post('/api/build', async (req, res) => {
    const recipeId = String(req.body?.recipe || 'typescript')
    const recipe = BUILD_RECIPES[recipeId]
    if (!recipe) return res.status(400).json({ error: 'unknown_recipe' })

    const started = Date.now()
    try {
      await mkdir(path.join(sandboxRoot, 'dist'), { recursive: true })
      const { stdout, stderr } = await execFileAsync(recipe.command, recipe.args, {
        cwd: recipe.cwd,
        timeout: 60_000,
        maxBuffer: 2_000_000,
        env: { ...process.env, STRATUS_USER: 'cloud' },
      })
      let artifact: string | null = null
      try {
        artifact = await readFile(path.join(sandboxRoot, 'dist', 'main.js'), 'utf8')
      } catch {
        artifact = null
      }
      res.json({
        ok: true,
        recipe: recipeId,
        durationMs: Date.now() - started,
        stdout,
        stderr,
        artifactPreview: artifact ? artifact.slice(0, 4000) : null,
      })
    } catch (error) {
      const err = error as {
        stdout?: string
        stderr?: string
        message?: string
        code?: number | string
      }
      res.status(422).json({
        ok: false,
        recipe: recipeId,
        durationMs: Date.now() - started,
        stdout: err.stdout ?? '',
        stderr: err.stderr ?? err.message ?? String(error),
        code: err.code ?? 1,
      })
    }
  })

  if (isProd) {
    const dist = path.join(root, 'dist')
    app.use(express.static(dist))
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(dist, 'index.html'))
    })
  } else {
    const { createServer: createViteServer } = await import('vite')
    const vite = await createViteServer({
      root,
      server: { middlewareMode: true },
      appType: 'spa',
    })
    app.use(vite.middlewares)
  }

  return app
}

const app = await createApp()
app.listen(port, '0.0.0.0', () => {
  console.log(`Stratus listening on http://127.0.0.1:${port}`)
})
