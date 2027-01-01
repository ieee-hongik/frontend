import { lazy, Suspense } from 'react'

const Markdown = lazy(async () => {
  const [{ default: Renderer }, { default: gfm }] = await Promise.all([
    import('react-markdown'),
    import('remark-gfm'),
  ])
  return {
    default: function MarkdownContent({ source }: { source: string }) {
      return (
        <Renderer remarkPlugins={[gfm]} skipHtml>
          {source}
        </Renderer>
      )
    },
  }
})

export function ProjectMarkdown({ source }: { source: string }) {
  return (
    <div className="project-markdown">
      <Suspense>
        <Markdown source={source} />
      </Suspense>
    </div>
  )
}
