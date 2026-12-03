import { Fragment, useMemo } from 'react'
import { formatAnswer, type AnswerLine } from '../lib/formatAnswer'

function Line({ spans }: { spans: AnswerLine }) {
  return (
    <>
      {spans.map((span, i) =>
        span.bold ? (
          <strong key={i} className="font-semibold text-zinc-900">
            {span.text}
          </strong>
        ) : (
          <Fragment key={i}>{span.text}</Fragment>
        )
      )}
    </>
  )
}

export function FormattedAnswer({ text }: { text: string }) {
  const blocks = useMemo(() => formatAnswer(text), [text])

  return (
    <div className="space-y-2 text-sm leading-relaxed text-zinc-700">
      {blocks.map((block, i) => {
        if (block.type === 'list') {
          const ListTag = block.ordered ? 'ol' : 'ul'
          return (
            <ListTag key={i} className={block.ordered ? 'list-decimal space-y-1 pl-5' : 'list-disc space-y-1 pl-5'}>
              {block.items.map((item, j) => (
                <li key={j}>
                  <Line spans={item} />
                </li>
              ))}
            </ListTag>
          )
        }
        return (
          <p key={i}>
            {block.lines.map((line, j) => (
              <Fragment key={j}>
                {j > 0 && <br />}
                <Line spans={line} />
              </Fragment>
            ))}
          </p>
        )
      })}
    </div>
  )
}
