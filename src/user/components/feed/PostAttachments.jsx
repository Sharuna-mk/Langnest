import React, { useMemo, useState } from 'react'
import { FiCheck, FiCopy, FiDownload, FiExternalLink, FiFileText } from 'react-icons/fi'
import hljs from 'highlight.js/lib/core'
import javascript from 'highlight.js/lib/languages/javascript'
import typescript from 'highlight.js/lib/languages/typescript'
import python from 'highlight.js/lib/languages/python'
import java from 'highlight.js/lib/languages/java'
import cpp from 'highlight.js/lib/languages/cpp'
import c from 'highlight.js/lib/languages/c'
import json from 'highlight.js/lib/languages/json'
import xml from 'highlight.js/lib/languages/xml'
import css from 'highlight.js/lib/languages/css'
import markdown from 'highlight.js/lib/languages/markdown'
import 'highlight.js/styles/github-dark.css'
import { formatSize } from '../../../utils/postFiles'

// Only the languages the app accepts are bundled
hljs.registerLanguage('javascript', javascript)
hljs.registerLanguage('typescript', typescript)
hljs.registerLanguage('python', python)
hljs.registerLanguage('java', java)
hljs.registerLanguage('cpp', cpp)
hljs.registerLanguage('c', c)
hljs.registerLanguage('json', json)
hljs.registerLanguage('html', xml)
hljs.registerLanguage('css', css)
hljs.registerLanguage('markdown', markdown)

function CodeBlock({ attachment }) {
  const [copied, setCopied] = useState(false)
  const { content = '', language = '', name } = attachment

  const html = useMemo(() => {
    if (language && hljs.getLanguage(language)) return hljs.highlight(content, { language }).value
    return hljs.highlightAuto(content).value
  }, [content, language])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(content)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      setCopied(false)
    }
  }

  return (
    <figure className="fd-attach fd-code">
      <figcaption>
        <span>{name}{language ? ` · ${language}` : ''}</span>
        <button type="button" onClick={copy} aria-label="Copy code">
          {copied ? <FiCheck aria-hidden="true" /> : <FiCopy aria-hidden="true" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </figcaption>
      <pre><code className="hljs" dangerouslySetInnerHTML={{ __html: html }} /></pre>
      {attachment.url && (
        <a href={attachment.url} download={name} target="_blank" rel="noreferrer" className="fd-code-download">
          <FiDownload aria-hidden="true" /> Download file
        </a>
      )}
    </figure>
  )
}

function FileCard({ attachment }) {
  const { url, name = 'File', size, type, mimeType = '' } = attachment
  const isPdf = mimeType === 'application/pdf' || name.toLowerCase().endsWith('.pdf')
  return (
    <a className="fd-attach fd-file" href={url} target="_blank" rel="noreferrer" {...(isPdf ? {} : { download: name })}>
      <FiFileText aria-hidden="true" />
      <span>
        <b>{name}</b>
        <small>{type === 'document' ? (isPdf ? 'PDF' : name.split('.').pop().toUpperCase()) : 'File'}{size ? ` · ${formatSize(size)}` : ''}</small>
      </span>
      {isPdf ? <FiExternalLink aria-hidden="true" /> : <FiDownload aria-hidden="true" />}
      <span className="sr-only">{isPdf ? 'Open' : 'Download'}</span>
    </a>
  )
}

// Everything except images, which the post shows in its picture carousel
function PostAttachments({ attachments = [] }) {
  const others = attachments.filter((item) => item.type !== 'image')
  if (others.length === 0) return null

  return (
    <div className="fd-attachments">
      {others.map((item, index) => {
        const key = item.publicId || `${item.name}-${index}`
        if (item.type === 'video') {
          return (
            <div className="fd-attach fd-video" key={key}>
              <video src={item.url} controls preload="metadata" />
            </div>
          )
        }
        if (item.type === 'code') return <CodeBlock key={key} attachment={item} />
        return <FileCard key={key} attachment={item} />
      })}
    </div>
  )
}

export default PostAttachments
