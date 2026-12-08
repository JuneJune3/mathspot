import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import ProxySearch from '../components/ProxySearch'
import LinkGenerator from '../components/LinkGenerator'
import { ChevronDown, ChevronUp, Link as LinkIcon } from 'lucide-react'

export const Route = createFileRoute('/proxy')({
  head: () => ({ meta: [{ title: 'Proxy — MathSpot' }, { name: 'description', content: 'Mathspot is the plsce where all math live' }, { property: 'og:title', content: 'Proxy — MathSpot' }, { property: 'og:description', content: 'Mathspot is the plsce where all math live' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }),
  component: ProxyPage,
})

function ProxyPage() {
  const [linksOpen, setLinksOpen] = useState(false)

  return (
    <div className="text-site-import-foreground">
      <div className="max-w-4xl mx-auto space-y-4">
        <ProxySearch />

        {/* Collapsible Link Generator */}
        <div className="rounded-2xl border border-neutral-800 bg-[#0a0a0c] overflow-hidden">
          <button
            onClick={() => setLinksOpen(!linksOpen)}
            className="w-full flex items-center justify-between px-5 py-3 text-sm font-medium text-neutral-300 hover:text-white hover:bg-neutral-800/40 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <LinkIcon className="w-4 h-4" />
              Backup Link Generator
            </span>
            {linksOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          {linksOpen && (
            <div className="border-t border-neutral-800">
              <LinkGenerator />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
