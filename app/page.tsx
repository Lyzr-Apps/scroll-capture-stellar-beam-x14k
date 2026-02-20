'use client'

import React from 'react'
import { useState, useCallback, useRef, useEffect } from 'react'
import { callAIAgent, type AIAgentResponse } from '@/lib/aiAgent'
import { FiSearch, FiTrendingUp, FiEdit3, FiCopy, FiTrash2, FiPlus, FiBarChart2, FiZap, FiTwitter, FiChevronDown, FiChevronUp, FiCheck, FiAlertCircle, FiRefreshCw, FiBookOpen, FiHash, FiMessageCircle, FiHeart, FiEye, FiRepeat, FiClock, FiTarget, FiFileText, FiStar, FiX } from 'react-icons/fi'

// ── Theme Variables ──
const THEME_VARS: React.CSSProperties & Record<string, string> = {
  '--background': '0 0% 100%',
  '--foreground': '222 47% 11%',
  '--card': '0 0% 98%',
  '--card-foreground': '222 47% 11%',
  '--primary': '222 47% 11%',
  '--primary-foreground': '210 40% 98%',
  '--secondary': '210 40% 96%',
  '--secondary-foreground': '222 47% 11%',
  '--accent': '210 40% 92%',
  '--accent-foreground': '222 47% 11%',
  '--destructive': '0 84% 60%',
  '--muted': '210 40% 94%',
  '--muted-foreground': '215 16% 47%',
  '--border': '214 32% 91%',
  '--input': '214 32% 85%',
  '--ring': '222 47% 11%',
  '--chart-1': '12 76% 61%',
  '--chart-2': '173 58% 39%',
  '--chart-3': '197 37% 24%',
  '--chart-4': '43 74% 66%',
  '--chart-5': '27 87% 67%',
  '--radius': '0.875rem',
} as React.CSSProperties & Record<string, string>

// ── Interfaces ──
interface CapturedPost {
  id: string
  content: string
  author: string
  likes: number
  replies: number
  retweets: number
  views: number
  capturedAt: string
}

interface FeedAnalysis {
  overall_summary: string
  top_topics: Array<{ topic: string; frequency: string; avg_engagement: string }>
  effective_hooks: Array<{ hook_text: string; hook_type: string; effectiveness: string }>
  content_formats: Array<{ format: string; performance: string; recommendation: string }>
  tone_analysis: Array<{ tone: string; engagement_level: string; examples: string }>
  posting_recommendations: Array<{ recommendation: string; rationale: string }>
}

interface PostDraft {
  post_text: string
  format_type: string
  hook_style: string
  tone: string
  character_count: number
  why_it_works: string
  best_posting_time: string
}

interface PostDrafts {
  drafts: PostDraft[]
  general_tips: string[]
  content_calendar_suggestion: string
}

interface DraftPreferences {
  tone: string
  audience: string
  focus: string
}

// ── Constants ──
const FEED_ANALYZER_ID = '6998d1474657541456743c51'
const POST_DRAFTER_ID = '6998d1484657541456743c53'
const STORAGE_KEY = 'feedforge_posts'

const SAMPLE_POSTS: CapturedPost[] = [
  {
    id: 'sample-1',
    content: 'Just shipped our new AI feature. The secret? We spent 80% of the time on data quality, not model architecture.\n\nStop chasing the latest model. Start fixing your data pipeline.',
    author: 'aigurudev',
    likes: 2340,
    replies: 187,
    retweets: 412,
    views: 89000,
    capturedAt: '2025-01-15T10:30:00Z',
  },
  {
    id: 'sample-2',
    content: 'Hot take: Most "10x developers" are actually just developers who learned to say no to 9 out of 10 tasks.\n\nFocus is the real superpower.',
    author: 'techphilosopher',
    likes: 5120,
    replies: 342,
    retweets: 891,
    views: 234000,
    capturedAt: '2025-01-14T08:15:00Z',
  },
  {
    id: 'sample-3',
    content: 'Thread: How I grew from 500 to 50K followers in 6 months.\n\n1/ I studied what worked in my feed\n2/ I posted consistently at peak hours\n3/ I engaged genuinely with replies\n4/ I never used engagement pods\n\nHere is the breakdown...',
    author: 'growthsarah',
    likes: 8900,
    replies: 567,
    retweets: 1230,
    views: 456000,
    capturedAt: '2025-01-13T14:00:00Z',
  },
  {
    id: 'sample-4',
    content: 'The best marketing strategy I have seen this year:\n\n- Build in public\n- Share failures openly\n- Celebrate customer wins\n\nAuthenticity beats advertising. Every. Single. Time.',
    author: 'marketingmaven',
    likes: 3450,
    replies: 210,
    retweets: 560,
    views: 120000,
    capturedAt: '2025-01-12T11:45:00Z',
  },
  {
    id: 'sample-5',
    content: 'Unpopular opinion: Remote work is not the future.\n\nAsync-first work is.\n\nThe office vs remote debate misses the point entirely. It is about giving people control over their time, not their location.',
    author: 'futureofwork',
    likes: 6780,
    replies: 890,
    retweets: 1100,
    views: 310000,
    capturedAt: '2025-01-11T09:20:00Z',
  },
]

// ── Markdown Renderer ──
function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

// ── Error Boundary ──
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ── Glass Card base classes ──
const glassCard = 'backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] shadow-md'

// ── Section Navigation ──
type Section = 'library' | 'analysis' | 'drafts'

// ── Sidebar Component ──
function Sidebar({
  activeSection,
  onNavigate,
  postCount,
  hasAnalysis,
  hasDrafts,
  sidebarOpen,
  onCloseSidebar,
}: {
  activeSection: Section
  onNavigate: (s: Section) => void
  postCount: number
  hasAnalysis: boolean
  hasDrafts: boolean
  sidebarOpen: boolean
  onCloseSidebar: () => void
}) {
  const navItems: { id: Section; label: string; icon: React.ReactNode; badge?: string; disabled?: boolean }[] = [
    {
      id: 'library',
      label: 'Post Library',
      icon: <FiBookOpen className="w-5 h-5" />,
      badge: postCount > 0 ? String(postCount) : undefined,
    },
    {
      id: 'analysis',
      label: 'Feed Analysis',
      icon: <FiBarChart2 className="w-5 h-5" />,
    },
    {
      id: 'drafts',
      label: 'Draft Posts',
      icon: <FiEdit3 className="w-5 h-5" />,
    },
  ]

  return (
    <>
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/20 z-30 lg:hidden" onClick={onCloseSidebar} />
      )}
      <aside
        className={`fixed top-0 left-0 z-40 h-full w-64 border-r border-[hsl(214,32%,91%)] bg-[hsl(210,40%,97%)] transition-transform duration-300 lg:translate-x-0 lg:static lg:z-auto ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex items-center gap-3 p-6 border-b border-[hsl(214,32%,91%)]">
          <div className="w-9 h-9 rounded-[0.875rem] bg-[hsl(222,47%,11%)] flex items-center justify-center">
            <FiTwitter className="w-5 h-5 text-[hsl(210,40%,98%)]" />
          </div>
          <div>
            <h1 className="font-serif font-bold text-lg text-[hsl(222,47%,11%)] tracking-[-0.01em]">FeedForge</h1>
          </div>
        </div>
        <nav className="p-4 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                onNavigate(item.id)
                onCloseSidebar()
              }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-[0.875rem] text-sm font-medium transition-all duration-200 ${activeSection === item.id ? 'bg-[hsl(222,47%,11%)] text-[hsl(210,40%,98%)] shadow-md' : 'text-[hsl(215,16%,47%)] hover:bg-[hsl(210,40%,92%)] hover:text-[hsl(222,47%,11%)]'}`}
            >
              {item.icon}
              <span className="flex-1 text-left">{item.label}</span>
              {item.badge && (
                <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${activeSection === item.id ? 'bg-white/20 text-white' : 'bg-[hsl(210,40%,92%)] text-[hsl(222,47%,11%)]'}`}>
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </nav>
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-[hsl(214,32%,91%)]">
          <div className={`${glassCard} p-3`}>
            <p className="text-xs text-[hsl(215,16%,47%)] leading-relaxed">
              AI-Powered X/Twitter Post Generator. Analyze your feed, discover patterns, and create engaging content.
            </p>
          </div>
        </div>
      </aside>
    </>
  )
}

// ── Post Card ──
function PostCard({ post, onDelete }: { post: CapturedPost; onDelete: (id: string) => void }) {
  return (
    <div className={`${glassCard} p-5 transition-all duration-300 hover:shadow-lg group`}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-[hsl(210,40%,92%)] flex items-center justify-center">
            <FiTwitter className="w-4 h-4 text-[hsl(222,47%,11%)]" />
          </div>
          <span className="text-sm font-semibold text-[hsl(222,47%,11%)] font-mono">@{post.author}</span>
        </div>
        <button
          onClick={() => onDelete(post.id)}
          className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-lg hover:bg-red-50 text-[hsl(0,84%,60%)]"
          aria-label="Delete post"
        >
          <FiTrash2 className="w-4 h-4" />
        </button>
      </div>
      <p className="text-sm text-[hsl(222,47%,11%)] leading-[1.55] mb-4 whitespace-pre-line">{post.content}</p>
      <div className="flex items-center gap-4 text-xs text-[hsl(215,16%,47%)]">
        <span className="flex items-center gap-1"><FiHeart className="w-3.5 h-3.5" /> {post.likes.toLocaleString()}</span>
        <span className="flex items-center gap-1"><FiMessageCircle className="w-3.5 h-3.5" /> {post.replies.toLocaleString()}</span>
        <span className="flex items-center gap-1"><FiRepeat className="w-3.5 h-3.5" /> {post.retweets.toLocaleString()}</span>
        <span className="flex items-center gap-1"><FiEye className="w-3.5 h-3.5" /> {post.views.toLocaleString()}</span>
      </div>
    </div>
  )
}

// ── Character Count Color ──
function getCharCountColor(count: number): string {
  if (count <= 250) return 'text-green-600'
  if (count <= 280) return 'text-yellow-600'
  return 'text-red-600'
}

function getCharCountBg(count: number): string {
  if (count <= 250) return 'bg-green-50 border-green-200'
  if (count <= 280) return 'bg-yellow-50 border-yellow-200'
  return 'bg-red-50 border-red-200'
}

// ── Draft Card ──
function DraftCard({ draft, index }: { draft: PostDraft; index: number }) {
  const [expanded, setExpanded] = useState(false)
  const [copied, setCopied] = useState(false)
  const [editing, setEditing] = useState(false)
  const [editText, setEditText] = useState(draft?.post_text ?? '')

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* silent fail */
    }
  }

  const charCount = typeof draft?.character_count === 'number' ? draft.character_count : (editText?.length ?? 0)

  return (
    <div className={`${glassCard} p-5 transition-all duration-300 hover:shadow-lg`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-full bg-[hsl(222,47%,11%)] text-[hsl(210,40%,98%)] flex items-center justify-center text-xs font-bold">
            {index + 1}
          </span>
          <span className="text-xs font-medium text-[hsl(215,16%,47%)] uppercase tracking-wider">Draft</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setEditing(!editing)}
            className="p-2 rounded-lg hover:bg-[hsl(210,40%,92%)] text-[hsl(215,16%,47%)] transition-colors"
            aria-label="Edit draft"
          >
            <FiEdit3 className="w-4 h-4" />
          </button>
          <button
            onClick={() => copyToClipboard(editText)}
            className="p-2 rounded-lg hover:bg-[hsl(210,40%,92%)] text-[hsl(215,16%,47%)] transition-colors"
            aria-label="Copy draft"
          >
            {copied ? <FiCheck className="w-4 h-4 text-green-600" /> : <FiCopy className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {editing ? (
        <textarea
          value={editText}
          onChange={(e) => setEditText(e.target.value)}
          className="w-full p-3 border border-[hsl(214,32%,91%)] rounded-lg text-sm text-[hsl(222,47%,11%)] bg-white resize-none focus:outline-none focus:ring-2 focus:ring-[hsl(222,47%,11%)]/20 min-h-[120px] leading-[1.55]"
        />
      ) : (
        <div className="p-4 bg-white rounded-lg border border-[hsl(214,32%,91%)] mb-3">
          <p className="text-sm text-[hsl(222,47%,11%)] leading-[1.55] whitespace-pre-line">{editText}</p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 mb-3 mt-3">
        {draft?.format_type && (
          <span className="px-2.5 py-1 rounded-full bg-[hsl(210,40%,96%)] text-[hsl(222,47%,11%)] text-xs font-medium flex items-center gap-1">
            <FiFileText className="w-3 h-3" /> {draft.format_type}
          </span>
        )}
        {draft?.hook_style && (
          <span className="px-2.5 py-1 rounded-full bg-[hsl(210,40%,96%)] text-[hsl(222,47%,11%)] text-xs font-medium flex items-center gap-1">
            <FiZap className="w-3 h-3" /> {draft.hook_style}
          </span>
        )}
        {draft?.tone && (
          <span className="px-2.5 py-1 rounded-full bg-[hsl(210,40%,96%)] text-[hsl(222,47%,11%)] text-xs font-medium flex items-center gap-1">
            <FiTarget className="w-3 h-3" /> {draft.tone}
          </span>
        )}
        <span className={`px-2.5 py-1 rounded-full border text-xs font-mono font-medium ${getCharCountBg(charCount)} ${getCharCountColor(charCount)}`}>
          {editing ? editText.length : charCount} / 280
        </span>
      </div>

      {draft?.best_posting_time && (
        <div className="flex items-center gap-1.5 text-xs text-[hsl(215,16%,47%)] mb-3">
          <FiClock className="w-3.5 h-3.5" />
          <span>Best time: {draft.best_posting_time}</span>
        </div>
      )}

      {draft?.why_it_works && (
        <div>
          <button
            onClick={() => setExpanded(!expanded)}
            className="flex items-center gap-1.5 text-xs font-medium text-[hsl(215,16%,47%)] hover:text-[hsl(222,47%,11%)] transition-colors"
          >
            {expanded ? <FiChevronUp className="w-3.5 h-3.5" /> : <FiChevronDown className="w-3.5 h-3.5" />}
            Why it works
          </button>
          {expanded && (
            <div className="mt-2 p-3 bg-[hsl(210,40%,96%)] rounded-lg text-xs text-[hsl(222,47%,11%)] leading-[1.55]">
              {renderMarkdown(draft.why_it_works)}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ── Main Page ──
export default function Page() {
  // Section nav
  const [activeSection, setActiveSection] = useState<Section>('library')
  const [sidebarOpen, setSidebarOpen] = useState(false)

  // Post library
  const [posts, setPosts] = useState<CapturedPost[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [showAddForm, setShowAddForm] = useState(false)
  const [formData, setFormData] = useState({
    content: '',
    author: '',
    likes: '',
    replies: '',
    retweets: '',
    views: '',
  })

  // Sample data toggle
  const [sampleDataOn, setSampleDataOn] = useState(false)

  // Analysis
  const [analysis, setAnalysis] = useState<FeedAnalysis | null>(null)
  const [analysisLoading, setAnalysisLoading] = useState(false)
  const [analysisError, setAnalysisError] = useState<string | null>(null)

  // Drafts
  const [drafts, setDrafts] = useState<PostDrafts | null>(null)
  const [draftsLoading, setDraftsLoading] = useState(false)
  const [draftsError, setDraftsError] = useState<string | null>(null)
  const [preferences, setPreferences] = useState<DraftPreferences>({
    tone: 'Educational',
    audience: '',
    focus: '',
  })

  // Active agent tracking
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // Load posts from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed)) {
          setPosts(parsed)
        }
      }
    } catch {
      /* silent */
    }
  }, [])

  // Save posts to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(posts))
    } catch {
      /* silent */
    }
  }, [posts])

  // Handle sample data toggle
  useEffect(() => {
    if (sampleDataOn) {
      setPosts((prev) => {
        const existingIds = new Set(prev.map((p) => p.id))
        const newSamples = SAMPLE_POSTS.filter((s) => !existingIds.has(s.id))
        return [...prev, ...newSamples]
      })
    } else {
      setPosts((prev) => prev.filter((p) => !p.id.startsWith('sample-')))
    }
  }, [sampleDataOn])

  // Effective posts (with search filter)
  const filteredPosts = posts.filter((p) => {
    if (!searchQuery) return true
    const q = searchQuery.toLowerCase()
    return p.content.toLowerCase().includes(q) || p.author.toLowerCase().includes(q)
  })

  // Add post
  const addPost = useCallback(() => {
    if (!formData.content.trim()) return
    const newPost: CapturedPost = {
      id: `post-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      content: formData.content.trim(),
      author: formData.author.trim() || 'unknown',
      likes: parseInt(formData.likes) || 0,
      replies: parseInt(formData.replies) || 0,
      retweets: parseInt(formData.retweets) || 0,
      views: parseInt(formData.views) || 0,
      capturedAt: new Date().toISOString(),
    }
    setPosts((prev) => [newPost, ...prev])
    setFormData({ content: '', author: '', likes: '', replies: '', retweets: '', views: '' })
    setShowAddForm(false)
  }, [formData])

  // Delete post
  const deletePost = useCallback((id: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== id))
  }, [])

  // Analyze Feed
  const analyzeFeed = useCallback(async () => {
    if (posts.length === 0) return
    setAnalysisLoading(true)
    setAnalysisError(null)
    setActiveAgentId(FEED_ANALYZER_ID)

    const message = `Analyze these captured X/Twitter posts from my feed. Identify engagement patterns, trending topics, effective hooks, content formats, and tone patterns.\n\nCaptured Posts:\n${posts.map((p, i) => `Post ${i + 1}:\nAuthor: @${p.author}\nContent: ${p.content}\nLikes: ${p.likes} | Replies: ${p.replies} | Retweets: ${p.retweets} | Views: ${p.views}\nCaptured: ${p.capturedAt}`).join('\n\n')}`

    try {
      const result: AIAgentResponse = await callAIAgent(message, FEED_ANALYZER_ID)
      if (result.success && result?.response?.result) {
        const data = result.response.result
        setAnalysis({
          overall_summary: data?.overall_summary ?? '',
          top_topics: Array.isArray(data?.top_topics) ? data.top_topics : [],
          effective_hooks: Array.isArray(data?.effective_hooks) ? data.effective_hooks : [],
          content_formats: Array.isArray(data?.content_formats) ? data.content_formats : [],
          tone_analysis: Array.isArray(data?.tone_analysis) ? data.tone_analysis : [],
          posting_recommendations: Array.isArray(data?.posting_recommendations) ? data.posting_recommendations : [],
        })
        setActiveSection('analysis')
      } else {
        setAnalysisError(result?.error ?? 'Failed to analyze feed. Please try again.')
      }
    } catch (err) {
      setAnalysisError('An unexpected error occurred. Please try again.')
    } finally {
      setAnalysisLoading(false)
      setActiveAgentId(null)
    }
  }, [posts])

  // Draft Posts
  const draftPosts = useCallback(async () => {
    if (!analysis) return
    setDraftsLoading(true)
    setDraftsError(null)
    setActiveAgentId(POST_DRAFTER_ID)

    const message = `Based on the following feed analysis, generate personalized X/Twitter post drafts.\n\nFeed Analysis Summary:\n${analysis.overall_summary}\n\nTop Topics: ${JSON.stringify(analysis.top_topics)}\nEffective Hooks: ${JSON.stringify(analysis.effective_hooks)}\nBest Formats: ${JSON.stringify(analysis.content_formats)}\nTone Insights: ${JSON.stringify(analysis.tone_analysis)}\n\nUser Preferences:\nPreferred Tone: ${preferences.tone}\nTarget Audience: ${preferences.audience || 'General tech/business audience'}\nContent Focus: ${preferences.focus || 'Based on analysis trends'}`

    try {
      const result: AIAgentResponse = await callAIAgent(message, POST_DRAFTER_ID)
      if (result.success && result?.response?.result) {
        const data = result.response.result
        setDrafts({
          drafts: Array.isArray(data?.drafts) ? data.drafts : [],
          general_tips: Array.isArray(data?.general_tips) ? data.general_tips : [],
          content_calendar_suggestion: data?.content_calendar_suggestion ?? '',
        })
        setActiveSection('drafts')
      } else {
        setDraftsError(result?.error ?? 'Failed to generate drafts. Please try again.')
      }
    } catch (err) {
      setDraftsError('An unexpected error occurred. Please try again.')
    } finally {
      setDraftsLoading(false)
      setActiveAgentId(null)
    }
  }, [analysis, preferences])

  // ── Render: Library Section ──
  function renderLibrary() {
    return (
      <div className="space-y-6">
        {/* Header with Add button */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-serif font-bold text-2xl text-[hsl(222,47%,11%)] tracking-[-0.01em]">Post Library</h2>
            <p className="text-sm text-[hsl(215,16%,47%)] mt-1">
              Capture and manage X/Twitter posts for analysis. {posts.length > 0 ? `${posts.length} post${posts.length === 1 ? '' : 's'} saved.` : 'Add posts to get started.'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={analyzeFeed}
              disabled={posts.length === 0 || analysisLoading}
              className="flex items-center gap-2 px-4 py-2.5 rounded-[0.875rem] bg-[hsl(222,47%,11%)] text-[hsl(210,40%,98%)] text-sm font-medium transition-all duration-200 hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {analysisLoading ? (
                <FiRefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <FiBarChart2 className="w-4 h-4" />
              )}
              {analysisLoading ? 'Analyzing...' : 'Analyze My Feed'}
            </button>
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-[0.875rem] border border-[hsl(214,32%,91%)] bg-white text-[hsl(222,47%,11%)] text-sm font-medium hover:bg-[hsl(210,40%,96%)] transition-all duration-200"
            >
              {showAddForm ? <FiX className="w-4 h-4" /> : <FiPlus className="w-4 h-4" />}
              {showAddForm ? 'Cancel' : 'Add Post'}
            </button>
          </div>
        </div>

        {/* Analysis error */}
        {analysisError && (
          <div className="flex items-center gap-2 p-4 rounded-[0.875rem] bg-red-50 border border-red-200 text-red-700 text-sm">
            <FiAlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{analysisError}</span>
          </div>
        )}

        {/* Add Post Form */}
        {showAddForm && (
          <div className={`${glassCard} p-6`}>
            <h3 className="font-semibold text-sm text-[hsl(222,47%,11%)] mb-4 flex items-center gap-2">
              <FiPlus className="w-4 h-4" /> Capture a Post
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[hsl(215,16%,47%)] mb-1.5">Post Content *</label>
                <textarea
                  value={formData.content}
                  onChange={(e) => setFormData((prev) => ({ ...prev, content: e.target.value }))}
                  placeholder="Paste the tweet content here..."
                  rows={4}
                  className="w-full p-3 border border-[hsl(214,32%,91%)] rounded-lg text-sm text-[hsl(222,47%,11%)] bg-white resize-none focus:outline-none focus:ring-2 focus:ring-[hsl(222,47%,11%)]/20 leading-[1.55]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[hsl(215,16%,47%)] mb-1.5">Author Handle *</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[hsl(215,16%,47%)] text-sm">@</span>
                    <input
                      type="text"
                      value={formData.author}
                      onChange={(e) => setFormData((prev) => ({ ...prev, author: e.target.value }))}
                      placeholder="handle"
                      className="w-full pl-7 pr-3 py-2.5 border border-[hsl(214,32%,91%)] rounded-lg text-sm text-[hsl(222,47%,11%)] bg-white focus:outline-none focus:ring-2 focus:ring-[hsl(222,47%,11%)]/20"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[hsl(215,16%,47%)] mb-1.5">Likes</label>
                  <input
                    type="number"
                    value={formData.likes}
                    onChange={(e) => setFormData((prev) => ({ ...prev, likes: e.target.value }))}
                    placeholder="0"
                    min="0"
                    className="w-full px-3 py-2.5 border border-[hsl(214,32%,91%)] rounded-lg text-sm text-[hsl(222,47%,11%)] bg-white focus:outline-none focus:ring-2 focus:ring-[hsl(222,47%,11%)]/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[hsl(215,16%,47%)] mb-1.5">Replies</label>
                  <input
                    type="number"
                    value={formData.replies}
                    onChange={(e) => setFormData((prev) => ({ ...prev, replies: e.target.value }))}
                    placeholder="0"
                    min="0"
                    className="w-full px-3 py-2.5 border border-[hsl(214,32%,91%)] rounded-lg text-sm text-[hsl(222,47%,11%)] bg-white focus:outline-none focus:ring-2 focus:ring-[hsl(222,47%,11%)]/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[hsl(215,16%,47%)] mb-1.5">Retweets</label>
                  <input
                    type="number"
                    value={formData.retweets}
                    onChange={(e) => setFormData((prev) => ({ ...prev, retweets: e.target.value }))}
                    placeholder="0"
                    min="0"
                    className="w-full px-3 py-2.5 border border-[hsl(214,32%,91%)] rounded-lg text-sm text-[hsl(222,47%,11%)] bg-white focus:outline-none focus:ring-2 focus:ring-[hsl(222,47%,11%)]/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[hsl(215,16%,47%)] mb-1.5">Views</label>
                  <input
                    type="number"
                    value={formData.views}
                    onChange={(e) => setFormData((prev) => ({ ...prev, views: e.target.value }))}
                    placeholder="0"
                    min="0"
                    className="w-full px-3 py-2.5 border border-[hsl(214,32%,91%)] rounded-lg text-sm text-[hsl(222,47%,11%)] bg-white focus:outline-none focus:ring-2 focus:ring-[hsl(222,47%,11%)]/20"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  onClick={addPost}
                  disabled={!formData.content.trim()}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-[0.875rem] bg-[hsl(222,47%,11%)] text-[hsl(210,40%,98%)] text-sm font-medium transition-all duration-200 hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <FiPlus className="w-4 h-4" /> Save Post
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Search */}
        {posts.length > 0 && (
          <div className="relative">
            <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[hsl(215,16%,47%)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search posts by content or author..."
              className="w-full pl-10 pr-4 py-3 border border-[hsl(214,32%,91%)] rounded-[0.875rem] text-sm text-[hsl(222,47%,11%)] bg-white focus:outline-none focus:ring-2 focus:ring-[hsl(222,47%,11%)]/20"
            />
          </div>
        )}

        {/* Post Grid */}
        {filteredPosts.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredPosts.map((post) => (
              <PostCard key={post.id} post={post} onDelete={deletePost} />
            ))}
          </div>
        ) : posts.length > 0 ? (
          <div className={`${glassCard} p-8 text-center`}>
            <FiSearch className="w-8 h-8 text-[hsl(215,16%,47%)] mx-auto mb-3" />
            <p className="text-sm text-[hsl(215,16%,47%)]">No posts match your search.</p>
          </div>
        ) : (
          <div className={`${glassCard} p-12 text-center`}>
            <div className="w-16 h-16 rounded-full bg-[hsl(210,40%,96%)] flex items-center justify-center mx-auto mb-4">
              <FiTwitter className="w-8 h-8 text-[hsl(215,16%,47%)]" />
            </div>
            <h3 className="font-serif font-semibold text-lg text-[hsl(222,47%,11%)] mb-2">No Posts Yet</h3>
            <p className="text-sm text-[hsl(215,16%,47%)] max-w-sm mx-auto mb-4">
              Start by adding X/Twitter posts from your feed. Capture content, engagement metrics, and author info to build your analysis library.
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={() => setShowAddForm(true)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-[0.875rem] bg-[hsl(222,47%,11%)] text-[hsl(210,40%,98%)] text-sm font-medium hover:shadow-lg transition-all duration-200"
              >
                <FiPlus className="w-4 h-4" /> Add Your First Post
              </button>
              <span className="text-xs text-[hsl(215,16%,47%)]">or</span>
              <button
                onClick={() => setSampleDataOn(true)}
                className="text-sm font-medium text-[hsl(222,47%,11%)] underline underline-offset-2 hover:text-[hsl(215,16%,47%)] transition-colors"
              >
                Load Sample Data
              </button>
            </div>
          </div>
        )}
      </div>
    )
  }

  // ── Render: Analysis Section ──
  function renderAnalysis() {
    const topics = analysis ? (Array.isArray(analysis.top_topics) ? analysis.top_topics : []) : []
    const hooks = analysis ? (Array.isArray(analysis.effective_hooks) ? analysis.effective_hooks : []) : []
    const formats = analysis ? (Array.isArray(analysis.content_formats) ? analysis.content_formats : []) : []
    const tones = analysis ? (Array.isArray(analysis.tone_analysis) ? analysis.tone_analysis : []) : []
    const recs = analysis ? (Array.isArray(analysis.posting_recommendations) ? analysis.posting_recommendations : []) : []

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-serif font-bold text-2xl text-[hsl(222,47%,11%)] tracking-[-0.01em]">Feed Analysis</h2>
            <p className="text-sm text-[hsl(215,16%,47%)] mt-1">
              {analysis ? 'AI-generated insights from your post library.' : 'Run analysis on your post library to discover patterns.'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {analysis && (
              <button
                onClick={analyzeFeed}
                disabled={posts.length === 0 || analysisLoading}
                className="flex items-center gap-2 px-4 py-2.5 rounded-[0.875rem] border border-[hsl(214,32%,91%)] bg-white text-[hsl(222,47%,11%)] text-sm font-medium hover:bg-[hsl(210,40%,96%)] transition-all duration-200 disabled:opacity-50"
              >
                <FiRefreshCw className={`w-4 h-4 ${analysisLoading ? 'animate-spin' : ''}`} />
                Re-analyze
              </button>
            )}
            {analysis && (
              <button
                onClick={() => setActiveSection('drafts')}
                className="flex items-center gap-2 px-4 py-2.5 rounded-[0.875rem] bg-[hsl(222,47%,11%)] text-[hsl(210,40%,98%)] text-sm font-medium hover:shadow-lg transition-all duration-200"
              >
                <FiEdit3 className="w-4 h-4" /> Draft Posts
              </button>
            )}
          </div>
        </div>

        {analysisError && (
          <div className="flex items-center gap-2 p-4 rounded-[0.875rem] bg-red-50 border border-red-200 text-red-700 text-sm">
            <FiAlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{analysisError}</span>
          </div>
        )}

        {analysisLoading && (
          <div className={`${glassCard} p-12 text-center`}>
            <FiRefreshCw className="w-8 h-8 text-[hsl(222,47%,11%)] mx-auto mb-4 animate-spin" />
            <p className="text-sm font-medium text-[hsl(222,47%,11%)] mb-1">Analyzing your feed...</p>
            <p className="text-xs text-[hsl(215,16%,47%)]">The AI is identifying patterns, topics, and engagement drivers.</p>
          </div>
        )}

        {!analysis && !analysisLoading && (
          <div className={`${glassCard} p-12 text-center`}>
            <div className="w-16 h-16 rounded-full bg-[hsl(210,40%,96%)] flex items-center justify-center mx-auto mb-4">
              <FiBarChart2 className="w-8 h-8 text-[hsl(215,16%,47%)]" />
            </div>
            <h3 className="font-serif font-semibold text-lg text-[hsl(222,47%,11%)] mb-2">No Analysis Yet</h3>
            <p className="text-sm text-[hsl(215,16%,47%)] max-w-sm mx-auto mb-4">
              Add posts to your library and click "Analyze My Feed" to discover engagement patterns, top topics, and content strategies.
            </p>
            <button
              onClick={() => setActiveSection('library')}
              className="flex items-center gap-2 mx-auto px-4 py-2.5 rounded-[0.875rem] bg-[hsl(222,47%,11%)] text-[hsl(210,40%,98%)] text-sm font-medium hover:shadow-lg transition-all duration-200"
            >
              <FiBookOpen className="w-4 h-4" /> Go to Post Library
            </button>
          </div>
        )}

        {analysis && !analysisLoading && (
          <>
            {/* Overall Summary */}
            {analysis.overall_summary && (
              <div className={`${glassCard} p-6`}>
                <div className="flex items-center gap-2 mb-3">
                  <FiFileText className="w-5 h-5 text-[hsl(222,47%,11%)]" />
                  <h3 className="font-serif font-semibold text-base text-[hsl(222,47%,11%)]">Overall Summary</h3>
                </div>
                <div className="text-sm text-[hsl(222,47%,11%)] leading-[1.55]">
                  {renderMarkdown(analysis.overall_summary)}
                </div>
              </div>
            )}

            {/* Top Topics */}
            {topics.length > 0 && (
              <div className={`${glassCard} p-6`}>
                <div className="flex items-center gap-2 mb-4">
                  <FiHash className="w-5 h-5 text-[hsl(12,76%,61%)]" />
                  <h3 className="font-serif font-semibold text-base text-[hsl(222,47%,11%)]">Top Topics</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-[hsl(214,32%,91%)]">
                        <th className="text-left py-2.5 px-3 text-xs font-semibold text-[hsl(215,16%,47%)] uppercase tracking-wider">Topic</th>
                        <th className="text-left py-2.5 px-3 text-xs font-semibold text-[hsl(215,16%,47%)] uppercase tracking-wider">Frequency</th>
                        <th className="text-left py-2.5 px-3 text-xs font-semibold text-[hsl(215,16%,47%)] uppercase tracking-wider">Avg Engagement</th>
                      </tr>
                    </thead>
                    <tbody>
                      {topics.map((t, i) => (
                        <tr key={i} className="border-b border-[hsl(214,32%,91%)]/50 last:border-0">
                          <td className="py-2.5 px-3 font-medium text-[hsl(222,47%,11%)]">{t?.topic ?? '-'}</td>
                          <td className="py-2.5 px-3 text-[hsl(215,16%,47%)] font-mono text-xs">{t?.frequency ?? '-'}</td>
                          <td className="py-2.5 px-3 text-[hsl(215,16%,47%)] font-mono text-xs">{t?.avg_engagement ?? '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Effective Hooks */}
            {hooks.length > 0 && (
              <div className={`${glassCard} p-6`}>
                <div className="flex items-center gap-2 mb-4">
                  <FiZap className="w-5 h-5 text-[hsl(43,74%,66%)]" />
                  <h3 className="font-serif font-semibold text-base text-[hsl(222,47%,11%)]">Effective Hooks</h3>
                </div>
                <div className="space-y-3">
                  {hooks.map((h, i) => (
                    <div key={i} className="p-4 bg-white rounded-lg border border-[hsl(214,32%,91%)]">
                      <p className="text-sm font-medium text-[hsl(222,47%,11%)] mb-2 italic">"{h?.hook_text ?? ''}"</p>
                      <div className="flex flex-wrap items-center gap-2">
                        {h?.hook_type && (
                          <span className="px-2 py-0.5 rounded-full bg-[hsl(43,74%,66%)]/20 text-[hsl(222,47%,11%)] text-xs font-medium">
                            {h.hook_type}
                          </span>
                        )}
                        {h?.effectiveness && (
                          <span className="text-xs text-[hsl(215,16%,47%)]">{h.effectiveness}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Content Formats & Tone Analysis - side by side on large screens */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Content Formats */}
              {formats.length > 0 && (
                <div className={`${glassCard} p-6`}>
                  <div className="flex items-center gap-2 mb-4">
                    <FiFileText className="w-5 h-5 text-[hsl(173,58%,39%)]" />
                    <h3 className="font-serif font-semibold text-base text-[hsl(222,47%,11%)]">Content Formats</h3>
                  </div>
                  <div className="space-y-3">
                    {formats.map((f, i) => (
                      <div key={i} className="p-4 bg-white rounded-lg border border-[hsl(214,32%,91%)]">
                        <p className="text-sm font-semibold text-[hsl(222,47%,11%)] mb-1">{f?.format ?? '-'}</p>
                        <p className="text-xs text-[hsl(215,16%,47%)] mb-2">{f?.performance ?? ''}</p>
                        {f?.recommendation && (
                          <div className="flex items-start gap-1.5 text-xs text-[hsl(173,58%,39%)]">
                            <FiTarget className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                            <span>{f.recommendation}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Tone Analysis */}
              {tones.length > 0 && (
                <div className={`${glassCard} p-6`}>
                  <div className="flex items-center gap-2 mb-4">
                    <FiMessageCircle className="w-5 h-5 text-[hsl(197,37%,24%)]" />
                    <h3 className="font-serif font-semibold text-base text-[hsl(222,47%,11%)]">Tone Analysis</h3>
                  </div>
                  <div className="space-y-3">
                    {tones.map((t, i) => (
                      <div key={i} className="p-4 bg-white rounded-lg border border-[hsl(214,32%,91%)]">
                        <div className="flex items-center justify-between mb-2">
                          <p className="text-sm font-semibold text-[hsl(222,47%,11%)]">{t?.tone ?? '-'}</p>
                          {t?.engagement_level && (
                            <span className="px-2 py-0.5 rounded-full bg-[hsl(197,37%,24%)]/10 text-[hsl(197,37%,24%)] text-xs font-medium">
                              {t.engagement_level}
                            </span>
                          )}
                        </div>
                        {t?.examples && (
                          <p className="text-xs text-[hsl(215,16%,47%)] leading-[1.55]">{t.examples}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Posting Recommendations */}
            {recs.length > 0 && (
              <div className={`${glassCard} p-6`}>
                <div className="flex items-center gap-2 mb-4">
                  <FiStar className="w-5 h-5 text-[hsl(27,87%,67%)]" />
                  <h3 className="font-serif font-semibold text-base text-[hsl(222,47%,11%)]">Posting Recommendations</h3>
                </div>
                <div className="space-y-3">
                  {recs.map((r, i) => (
                    <div key={i} className="flex items-start gap-3 p-4 bg-white rounded-lg border border-[hsl(214,32%,91%)]">
                      <div className="w-6 h-6 rounded-full bg-[hsl(27,87%,67%)]/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-xs font-bold text-[hsl(27,87%,67%)]">{i + 1}</span>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-[hsl(222,47%,11%)] mb-1">{r?.recommendation ?? '-'}</p>
                        {r?.rationale && (
                          <p className="text-xs text-[hsl(215,16%,47%)] leading-[1.55]">{r.rationale}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    )
  }

  // ── Render: Drafts Section ──
  function renderDrafts() {
    const draftsList = drafts ? (Array.isArray(drafts.drafts) ? drafts.drafts : []) : []
    const tips = drafts ? (Array.isArray(drafts.general_tips) ? drafts.general_tips : []) : []

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-serif font-bold text-2xl text-[hsl(222,47%,11%)] tracking-[-0.01em]">Draft Posts</h2>
            <p className="text-sm text-[hsl(215,16%,47%)] mt-1">
              {drafts ? `${draftsList.length} draft${draftsList.length === 1 ? '' : 's'} generated.` : 'Generate post drafts based on your feed analysis.'}
            </p>
          </div>
          {drafts && (
            <button
              onClick={draftPosts}
              disabled={!analysis || draftsLoading}
              className="flex items-center gap-2 px-4 py-2.5 rounded-[0.875rem] border border-[hsl(214,32%,91%)] bg-white text-[hsl(222,47%,11%)] text-sm font-medium hover:bg-[hsl(210,40%,96%)] transition-all duration-200 disabled:opacity-50"
            >
              <FiRefreshCw className={`w-4 h-4 ${draftsLoading ? 'animate-spin' : ''}`} />
              Regenerate
            </button>
          )}
        </div>

        {draftsError && (
          <div className="flex items-center gap-2 p-4 rounded-[0.875rem] bg-red-50 border border-red-200 text-red-700 text-sm">
            <FiAlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{draftsError}</span>
          </div>
        )}

        {/* Preferences */}
        <div className={`${glassCard} p-6`}>
          <h3 className="font-semibold text-sm text-[hsl(222,47%,11%)] mb-4 flex items-center gap-2">
            <FiTarget className="w-4 h-4" /> Drafting Preferences
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[hsl(215,16%,47%)] mb-1.5">Preferred Tone</label>
              <select
                value={preferences.tone}
                onChange={(e) => setPreferences((prev) => ({ ...prev, tone: e.target.value }))}
                className="w-full px-3 py-2.5 border border-[hsl(214,32%,91%)] rounded-lg text-sm text-[hsl(222,47%,11%)] bg-white focus:outline-none focus:ring-2 focus:ring-[hsl(222,47%,11%)]/20 appearance-none cursor-pointer"
              >
                <option value="Educational">Educational</option>
                <option value="Humorous">Humorous</option>
                <option value="Provocative">Provocative</option>
                <option value="Storytelling">Storytelling</option>
                <option value="Professional">Professional</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[hsl(215,16%,47%)] mb-1.5">Target Audience</label>
              <input
                type="text"
                value={preferences.audience}
                onChange={(e) => setPreferences((prev) => ({ ...prev, audience: e.target.value }))}
                placeholder="e.g., Tech founders, developers"
                className="w-full px-3 py-2.5 border border-[hsl(214,32%,91%)] rounded-lg text-sm text-[hsl(222,47%,11%)] bg-white focus:outline-none focus:ring-2 focus:ring-[hsl(222,47%,11%)]/20"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[hsl(215,16%,47%)] mb-1.5">Content Focus</label>
              <input
                type="text"
                value={preferences.focus}
                onChange={(e) => setPreferences((prev) => ({ ...prev, focus: e.target.value }))}
                placeholder="e.g., AI trends, startup lessons"
                className="w-full px-3 py-2.5 border border-[hsl(214,32%,91%)] rounded-lg text-sm text-[hsl(222,47%,11%)] bg-white focus:outline-none focus:ring-2 focus:ring-[hsl(222,47%,11%)]/20"
              />
            </div>
          </div>
          <div className="mt-4 flex justify-end">
            <button
              onClick={draftPosts}
              disabled={!analysis || draftsLoading}
              className="flex items-center gap-2 px-5 py-2.5 rounded-[0.875rem] bg-[hsl(222,47%,11%)] text-[hsl(210,40%,98%)] text-sm font-medium transition-all duration-200 hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {draftsLoading ? (
                <FiRefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <FiZap className="w-4 h-4" />
              )}
              {draftsLoading ? 'Generating...' : 'Generate Drafts'}
            </button>
          </div>
          {!analysis && (
            <p className="mt-3 text-xs text-[hsl(215,16%,47%)] flex items-center gap-1.5">
              <FiAlertCircle className="w-3.5 h-3.5" />
              Run Feed Analysis first before generating drafts.
            </p>
          )}
        </div>

        {draftsLoading && (
          <div className={`${glassCard} p-12 text-center`}>
            <FiRefreshCw className="w-8 h-8 text-[hsl(222,47%,11%)] mx-auto mb-4 animate-spin" />
            <p className="text-sm font-medium text-[hsl(222,47%,11%)] mb-1">Generating drafts...</p>
            <p className="text-xs text-[hsl(215,16%,47%)]">The AI is crafting personalized post drafts based on your analysis.</p>
          </div>
        )}

        {!drafts && !draftsLoading && (
          <div className={`${glassCard} p-12 text-center`}>
            <div className="w-16 h-16 rounded-full bg-[hsl(210,40%,96%)] flex items-center justify-center mx-auto mb-4">
              <FiEdit3 className="w-8 h-8 text-[hsl(215,16%,47%)]" />
            </div>
            <h3 className="font-serif font-semibold text-lg text-[hsl(222,47%,11%)] mb-2">No Drafts Yet</h3>
            <p className="text-sm text-[hsl(215,16%,47%)] max-w-sm mx-auto">
              {analysis
                ? 'Set your preferences above and click "Generate Drafts" to create personalized post drafts.'
                : 'Complete a feed analysis first, then generate personalized post drafts here.'}
            </p>
          </div>
        )}

        {drafts && !draftsLoading && (
          <>
            {/* Draft Cards */}
            {draftsList.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {draftsList.map((draft, i) => (
                  <DraftCard key={i} draft={draft} index={i} />
                ))}
              </div>
            )}

            {/* General Tips */}
            {tips.length > 0 && (
              <div className={`${glassCard} p-6`}>
                <div className="flex items-center gap-2 mb-4">
                  <FiStar className="w-5 h-5 text-[hsl(43,74%,66%)]" />
                  <h3 className="font-serif font-semibold text-base text-[hsl(222,47%,11%)]">General Tips</h3>
                </div>
                <ul className="space-y-2">
                  {tips.map((tip, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-sm text-[hsl(222,47%,11%)] leading-[1.55]">
                      <FiCheck className="w-4 h-4 text-[hsl(173,58%,39%)] mt-0.5 flex-shrink-0" />
                      <span>{typeof tip === 'string' ? tip : String(tip)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Content Calendar Suggestion */}
            {drafts?.content_calendar_suggestion && (
              <div className={`${glassCard} p-6`}>
                <div className="flex items-center gap-2 mb-3">
                  <FiClock className="w-5 h-5 text-[hsl(12,76%,61%)]" />
                  <h3 className="font-serif font-semibold text-base text-[hsl(222,47%,11%)]">Content Calendar Suggestion</h3>
                </div>
                <div className="text-sm text-[hsl(222,47%,11%)] leading-[1.55]">
                  {renderMarkdown(drafts.content_calendar_suggestion)}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    )
  }

  return (
    <ErrorBoundary>
      <div style={THEME_VARS} className="min-h-screen bg-gradient-to-br from-[hsl(210,20%,97%)] via-[hsl(220,25%,95%)] to-[hsl(200,20%,96%)] text-[hsl(222,47%,11%)]">
        <div className="flex min-h-screen">
          {/* Sidebar */}
          <Sidebar
            activeSection={activeSection}
            onNavigate={setActiveSection}
            postCount={posts.length}
            hasAnalysis={!!analysis}
            hasDrafts={!!drafts}
            sidebarOpen={sidebarOpen}
            onCloseSidebar={() => setSidebarOpen(false)}
          />

          {/* Main Content */}
          <main className="flex-1 min-h-screen overflow-y-auto">
            {/* Top Bar (mobile) */}
            <div className="sticky top-0 z-20 lg:hidden flex items-center justify-between p-4 border-b border-[hsl(214,32%,91%)] bg-white/80 backdrop-blur-[16px]">
              <button
                onClick={() => setSidebarOpen(true)}
                className="p-2 rounded-lg hover:bg-[hsl(210,40%,96%)] text-[hsl(222,47%,11%)]"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </svg>
              </button>
              <h1 className="font-serif font-bold text-lg text-[hsl(222,47%,11%)]">FeedForge</h1>
              <div className="flex items-center gap-2">
                <span className="text-xs text-[hsl(215,16%,47%)]">Sample</span>
                <button
                  onClick={() => setSampleDataOn(!sampleDataOn)}
                  className={`relative w-10 h-5 rounded-full transition-colors duration-200 ${sampleDataOn ? 'bg-[hsl(222,47%,11%)]' : 'bg-[hsl(214,32%,91%)]'}`}
                >
                  <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform duration-200 shadow-sm ${sampleDataOn ? 'translate-x-5' : 'translate-x-0'}`} />
                </button>
              </div>
            </div>

            {/* Desktop Top Bar */}
            <div className="hidden lg:flex items-center justify-between p-6 pb-0">
              {/* Hero section */}
              <div className={`flex-1 ${glassCard} p-6 mr-4`}>
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="font-serif font-bold text-2xl text-[hsl(222,47%,11%)] tracking-[-0.01em] mb-1">
                      AI-Powered X/Twitter Post Generator
                    </h1>
                    <p className="text-sm text-[hsl(215,16%,47%)] leading-[1.55] max-w-xl">
                      Capture posts from your feed, analyze engagement patterns with AI, and generate personalized drafts optimized for your audience.
                    </p>
                  </div>
                  <div className="flex items-center gap-3 ml-4">
                    <span className="text-xs text-[hsl(215,16%,47%)]">Sample Data</span>
                    <button
                      onClick={() => setSampleDataOn(!sampleDataOn)}
                      className={`relative w-11 h-6 rounded-full transition-colors duration-200 ${sampleDataOn ? 'bg-[hsl(222,47%,11%)]' : 'bg-[hsl(214,32%,91%)]'}`}
                    >
                      <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform duration-200 shadow-sm ${sampleDataOn ? 'translate-x-5' : 'translate-x-0'}`} />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Content Area */}
            <div className="p-4 lg:p-6">
              {activeSection === 'library' && renderLibrary()}
              {activeSection === 'analysis' && renderAnalysis()}
              {activeSection === 'drafts' && renderDrafts()}

              {/* Agent Status Footer */}
              <div className="mt-8 mb-4">
                <div className={`${glassCard} p-4`}>
                  <div className="flex items-center gap-2 mb-3">
                    <FiZap className="w-4 h-4 text-[hsl(222,47%,11%)]" />
                    <h4 className="text-xs font-semibold text-[hsl(222,47%,11%)] uppercase tracking-wider">Powered By</h4>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex items-center gap-3 p-3 bg-white rounded-lg border border-[hsl(214,32%,91%)]">
                      <div className={`w-2 h-2 rounded-full ${activeAgentId === FEED_ANALYZER_ID ? 'bg-green-500 animate-pulse' : 'bg-[hsl(214,32%,91%)]'}`} />
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[hsl(222,47%,11%)] truncate">Feed Analyzer Agent</p>
                        <p className="text-[10px] text-[hsl(215,16%,47%)] font-mono truncate">Identifies engagement patterns, topics, and hooks</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 p-3 bg-white rounded-lg border border-[hsl(214,32%,91%)]">
                      <div className={`w-2 h-2 rounded-full ${activeAgentId === POST_DRAFTER_ID ? 'bg-green-500 animate-pulse' : 'bg-[hsl(214,32%,91%)]'}`} />
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[hsl(222,47%,11%)] truncate">Post Drafting Agent</p>
                        <p className="text-[10px] text-[hsl(215,16%,47%)] font-mono truncate">Generates personalized post drafts</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </main>
        </div>
      </div>
    </ErrorBoundary>
  )
}
