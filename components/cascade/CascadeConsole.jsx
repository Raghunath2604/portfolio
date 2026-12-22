'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { FiArrowLeft, FiMoon, FiRefreshCw, FiSun } from 'react-icons/fi'

function ProductGlyph({ id, color }) {
  const stroke = color || 'currentColor'
  switch (id) {
    case 'sku_anc_01':
      return (
        <svg viewBox="0 0 64 48" width="60" height="44" fill="none" aria-hidden="true">
          <path d="M16 28V22a16 16 0 0 1 32 0v6" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="11" y="25" width="9" height="16" rx="4" fill={stroke} />
          <rect x="44" y="25" width="9" height="16" rx="4" fill={stroke} />
        </svg>
      )
    case 'sku_key_05':
      return (
        <svg viewBox="0 0 64 48" width="62" height="44" fill="none" aria-hidden="true">
          <rect x="6" y="14" width="52" height="22" rx="4" fill="#0f172a" />
          <rect x="11" y="19" width="6" height="4" rx="1" fill="#e2e8f0" />
          <rect x="20" y="19" width="6" height="4" rx="1" fill="#e2e8f0" />
          <rect x="29" y="19" width="6" height="4" rx="1" fill="#e2e8f0" />
          <rect x="38" y="19" width="6" height="4" rx="1" fill="#e2e8f0" />
          <rect x="47" y="19" width="6" height="4" rx="1" fill={stroke} />
          <rect x="18" y="27" width="28" height="4" rx="1" fill="#94a3b8" />
        </svg>
      )
    case 'sku_lamp_02':
      return (
        <svg viewBox="0 0 64 48" width="56" height="44" fill="none" aria-hidden="true">
          <path d="M22 40h20" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M32 40V22L41 12" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M34 9l13 5-3 7-12-5 2-7Z" fill={stroke} />
        </svg>
      )
    case 'sku_cam_04':
      return (
        <svg viewBox="0 0 64 48" width="60" height="44" fill="none" aria-hidden="true">
          <rect x="10" y="14" width="44" height="26" rx="5" fill="#0f172a" />
          <rect x="22" y="9" width="14" height="6" rx="2" fill="#0f172a" />
          <circle cx="32" cy="27" r="9" fill="#f8fafc" />
          <circle cx="32" cy="27" r="5" fill={stroke} />
        </svg>
      )
    case 'sku_flask_03':
      return (
        <svg viewBox="0 0 64 48" width="54" height="44" fill="none" aria-hidden="true">
          <rect x="24" y="6" width="16" height="6" rx="2" fill="#0f172a" />
          <rect x="22" y="12" width="20" height="30" rx="5" fill={stroke} />
          <rect x="26" y="18" width="4" height="18" rx="2" fill="rgba(255,255,255,0.35)" />
        </svg>
      )
    case 'sku_pack_09':
      return (
        <svg viewBox="0 0 64 48" width="56" height="44" fill="none" aria-hidden="true">
          <path d="M24 12a8 8 0 0 1 16 0" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          <rect x="18" y="12" width="28" height="30" rx="7" fill={stroke} />
          <rect x="23" y="25" width="18" height="10" rx="3" fill="#0f172a" fillOpacity="0.2" />
        </svg>
      )
    default:
      return (
        <svg viewBox="0 0 64 48" width="56" height="44" fill="none" aria-hidden="true">
          <rect x="16" y="10" width="32" height="28" rx="8" fill={stroke} />
          <circle cx="32" cy="24" r="7" fill="#ffffff" fillOpacity="0.88" />
        </svg>
      )
  }
}
import {
  CATALOG_ITEMS,
  EXPERIMENTS,
  LATENCY_HISTOGRAM,
  LATENCY_SERIES,
  OPE_BENCHMARKS,
  OVERVIEW_FUNNEL,
  SEGMENT_LIFTS,
} from '@/data/cascadeData'
import styles from '@/styles/cascade/CascadeConsole.module.css'

const TABS = [
  'Overview',
  'Playground',
  'Exploration',
  'Experiments',
  'Evaluation',
  'Models',
  'Ops',
  'Settings',
  'Parcel',
]

function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function rankSlate({ exploreActive, exploreSlots, priorBonus, seed }) {
  const rng = mulberry32(seed)
  const scored = CATALOG_ITEMS.map((item) => {
    const ucb = item.coldStart ? 0.018 + priorBonus * 0.045 * (0.65 + rng() * 0.7) : 0.004 * rng()
    const total = item.baseCtr + (exploreActive ? ucb : 0)
    return { ...item, bonus: exploreActive ? ucb : 0, total }
  })

  const sortedExploit = [...scored].sort((a, b) => b.baseCtr - a.baseCtr)
  if (!exploreActive || exploreSlots === 0) {
    return sortedExploit.map((item, idx) => ({ ...item, slot: idx + 1, explored: false }))
  }

  const coldPool = scored.filter((i) => i.coldStart).sort((a, b) => b.total - a.total)
  const headPool = scored.filter((i) => !i.coldStart).sort((a, b) => b.total - a.total)

  const out = []
  let cIdx = 0
  let hIdx = 0
  let usedExplore = 0
  for (let s = 1; s <= 10; s++) {
    const pickExplore = (s === 4 || s === 8 || s === 6 || s === 10) && usedExplore < exploreSlots && cIdx < coldPool.length
    if (pickExplore) {
      out.push({ ...coldPool[cIdx++], slot: s, explored: true })
      usedExplore++
    } else if (hIdx < headPool.length) {
      out.push({ ...headPool[hIdx++], slot: s, explored: false })
    } else if (cIdx < coldPool.length) {
      out.push({ ...coldPool[cIdx++], slot: s, explored: true })
    }
  }
  return out
}

export default function CascadeConsole() {
  const [tab, setTab] = useState('Overview')
  const [exploreActive, setExploreActive] = useState(true)
  const [exploreSlots, setExploreSlots] = useState(2)
  const [priorBonus, setPriorBonus] = useState(0.45)
  const [seed, setSeed] = useState(42)
  const [selectedSlot, setSelectedSlot] = useState(4)
  const [expId, setExpId] = useState('exp_pop')
  const [estimator, setEstimator] = useState('DR')
  const [resetOpen, setResetOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const [themeMode, setThemeMode] = useState('light')

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('rg-theme')
      if (saved === 'dark' || saved === 'light') {
        requestAnimationFrame(() => setThemeMode(saved))
      }
    } catch {}
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = themeMode
    try { window.localStorage.setItem('rg-theme', themeMode) } catch {}
  }, [themeMode])

  const slate = useMemo(
    () => rankSlate({ exploreActive, exploreSlots, priorBonus, seed }),
    [exploreActive, exploreSlots, priorBonus, seed]
  )

  const activeExp = EXPERIMENTS.find((e) => e.id === expId) || EXPERIMENTS[0]
  const inspected = slate.find((s) => s.slot === selectedSlot) || slate[0]

  function handleReset() {
    setExploreSlots(2)
    setPriorBonus(0.45)
    setSeed(42)
    setExploreActive(true)
    setResetOpen(false)
    setNotice('Exploration posteriors reset to Beta-Bernoulli 0.3% CTR prior.')
    setTimeout(() => setNotice(''), 3200)
  }

  return (
    <div className={styles.shell}>
      <header className={styles.topbar}>
        <div className={styles.brandRow}>
          <Link href="/" className={styles.backLink}>
            <FiArrowLeft size={12} />
            <span>Portfolio</span>
          </Link>
          <span className={styles.brandMark}>
            <span className={styles.brandDot} aria-hidden="true" />
            <span>Cascade RecSys</span>
          </span>
        </div>

        <nav className={styles.pillNav} aria-label="Console workflows">
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`${styles.pill} ${tab === t ? styles.pillActive : ''}`}
            >
              {t}
            </button>
          ))}
        </nav>

        <div className={styles.rightControls}>
          <button
            type="button"
            className={styles.themeBtn}
            onClick={() => setThemeMode((m) => (m === 'light' ? 'dark' : 'light'))}
            aria-label={themeMode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={themeMode === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            {themeMode === 'dark' ? <FiSun size={14} /> : <FiMoon size={14} />}
          </button>
          <span className={styles.avatarBadge} title="Raghunathareddy GR">RG</span>
        </div>
      </header>

      <main className={styles.container}>
        {notice && (
          <div className={styles.noticeCard}>
            {notice}
          </div>
        )}

        {tab === 'Overview' && (
          <>
            <div className={styles.headerRow}>
              <div>
                <h1 className={styles.title}>Two-Stage Recommendation Engine</h1>
                <p className={styles.subtitle}>
                  Qdrant retrieval → LightGBM ranking → Beta-Bernoulli Thompson Sampling · 1.70M RetailRocket events (406K users · 165K items · 138 days)
                </p>
              </div>
              <div className={styles.actionRow}>
                <span className={styles.badgeChip}>35+ PyTest passing</span>
                <button type="button" className={styles.primaryBtn} onClick={() => setTab('Playground')}>
                  Open Playground
                </button>
              </div>
            </div>

            <div className={styles.gridHero}>
              <section className={styles.card}>
                <div className={styles.cardTitle}>
                  <span>Policy Funnel &amp; Measured Lift</span>
                  <span className={`${styles.statusPill} ${styles.okPill}`}>+79% NDCG@10</span>
                </div>
                <div className={styles.kpiRow}>
                  {OVERVIEW_FUNNEL.map((k) => (
                    <div key={k.label} className={styles.kpi}>
                      <strong>{k.value}</strong>
                      <span>{`${k.label} · ${k.sub}`}</span>
                    </div>
                  ))}
                </div>
                <div className={styles.funnelBars}>
                  {OVERVIEW_FUNNEL.map((k) => (
                    <div key={k.label} className={styles.barCol}>
                      <div className={styles.hatchedBar} style={{ height: `${k.pct}%`, backgroundColor: k.color }} />
                      <span className={styles.barLabel}>{k.label}</span>
                    </div>
                  ))}
                </div>
              </section>

              <aside className={styles.insightCard}>
                <span className={styles.insightTag}>Simulated A/B Lift · p &lt; 0.001</span>
                <div>
                  <div className={styles.insightBig}>+89.5%</div>
                  <p className={styles.insightCopy} style={{ marginTop: 10 }}>
                    Two-stage ranking + hierarchical Thompson Sampling (0.3% prior) outperforms popularity (95% CI: 74%–105%) and adds +19.5% vs single-stage retrieval (95% CI: 9%–30%).
                  </p>
                </div>
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  style={{ alignSelf: 'flex-start', border: 'none' }}
                  onClick={() => setTab('Experiments')}
                >
                  Inspect Experiments
                </button>
              </aside>
            </div>

            <div className={styles.grid2}>
              <section className={styles.card}>
                <div className={styles.cardTitle}>
                  <span>Serving Latency Trend (1 CPU)</span>
                  <span className={styles.badgeChip}>p50 3.3ms · p95 4.1ms</span>
                </div>
                <svg viewBox="0 0 420 125" style={{ width: '100%', height: 145 }} role="img" aria-label="Latency trend">
                  <path
                    d="M 10 92 L 75 84 L 140 68 L 205 90 L 270 76 L 335 80 L 405 74 L 405 115 L 10 115 Z"
                    fill="rgba(37, 99, 235, 0.14)"
                  />
                  <polyline
                    points="10,92 75,84 140,68 205,90 270,76 335,80 405,74"
                    fill="none"
                    stroke="#2563EB"
                    strokeWidth="2.5"
                  />
                  <polyline
                    points="10,60 75,54 140,42 205,62 270,48 335,52 405,46"
                    fill="none"
                    stroke="#F43F5E"
                    strokeWidth="2"
                    strokeDasharray="4 4"
                  />
                  {LATENCY_SERIES.map((d, i) => (
                    <text key={d.day} x={10 + i * 65} y="122" fontSize="9" fill="#64748b" fontFamily="monospace">
                      {d.day}
                    </text>
                  ))}
                </svg>
              </section>

              <section className={styles.card}>
                <div className={styles.cardTitle}>
                  <span>Pipeline &amp; Guardrails</span>
                  <span className={`${styles.statusPill} ${styles.okPill}`}>Healthy</span>
                </div>
                <div className={styles.progressLine}>
                  <div className={styles.progressHead}><span>Chronological Split Hygiene</span><span>100%</span></div>
                  <div className={styles.progressTrack}><div className={styles.progressFill} style={{ width: '100%', backgroundColor: '#10B981' }} /></div>
                </div>
                <div className={styles.progressLine}>
                  <div className={styles.progressHead}><span>Exploration Slot Cap</span><span>{`${exploreSlots} / 10`}</span></div>
                  <div className={styles.progressTrack}><div className={styles.progressFill} style={{ width: `${exploreSlots * 10}%`, backgroundColor: '#F59E0B' }} /></div>
                </div>
                <div className={styles.progressLine} style={{ marginBottom: 0 }}>
                  <div className={styles.progressHead}><span>NumPy Fallback Rate</span><span>0.00%</span></div>
                  <div className={styles.progressTrack}><div className={styles.progressFill} style={{ width: '2%', backgroundColor: '#2563EB' }} /></div>
                </div>
              </section>
            </div>
          </>
        )}

        {tab === 'Playground' && (
          <>
            <div className={styles.headerRow}>
              <div>
                <h1 className={styles.title}>Ranking Playground</h1>
                <p className={styles.subtitle}>Adjust post-cache Thompson Sampling exploration and re-rank the 10-slot slate live.</p>
              </div>
              <button type="button" className={styles.primaryBtn} onClick={() => setSeed((s) => s + 1)}>
                <FiRefreshCw size={12} style={{ display: 'inline', marginRight: 6 }} />
                Run slate
              </button>
            </div>

            <div className={styles.playLayout}>
              <aside className={styles.card}>
                <h2 className={styles.cardTitle}>Policy Controls</h2>
                <div className={styles.controlGroup}>
                  <label>
                    <span>Exploration active</span>
                    <input type="checkbox" checked={exploreActive} onChange={(e) => setExploreActive(e.target.checked)} />
                  </label>
                </div>
                <div className={styles.controlGroup}>
                  <label>
                    <span>Explore slots</span>
                    <span>{`${exploreSlots} / 10`}</span>
                  </label>
                  <input type="range" min="0" max="4" value={exploreSlots} onChange={(e) => setExploreSlots(Number(e.target.value))} />
                </div>
                <div className={styles.controlGroup}>
                  <label>
                    <span>Beta-Bernoulli boost</span>
                    <span>{priorBonus.toFixed(2)}</span>
                  </label>
                  <input type="range" min="0.1" max="1" step="0.05" value={priorBonus} onChange={(e) => setPriorBonus(Number(e.target.value))} />
                </div>
                <div className={styles.badgeChip}>{`Seed #${seed} · 3.3 ms simulated`}</div>
              </aside>

              <section className={styles.card}>
                <div className={styles.cardTitle}>
                  <span>Ranked Slate (10 slots)</span>
                  <span className={styles.badgeChip}>{exploreActive ? `Slots 4/8 Exploring` : 'Exploit only'}</span>
                </div>
                <div className={styles.slotGrid}>
                  {slate.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSelectedSlot(s.slot)}
                      className={`${styles.slotCard} ${s.explored ? styles.slotExplore : ''} ${selectedSlot === s.slot ? styles.slotSelected : ''}`}
                    >
                      <div className={styles.slotTop}>
                        <span>{`#${s.slot}`}</span>
                        {s.explored ? <span className={styles.expPill}>EXP</span> : <span>{s.category}</span>}
                      </div>
                      <strong className={styles.slotTitle}>{s.title}</strong>
                      <span className={styles.slotScore}>{`${(s.total * 100).toFixed(2)}% pCTR`}</span>
                    </button>
                  ))}
                </div>

                {inspected && (
                  <pre className={styles.debugBox}>
{JSON.stringify({
  policy: exploreActive ? 'two_stage_thompson_v2' : 'two_stage_exploit_only',
  slot: inspected.slot,
  sku_id: inspected.id,
  mode: inspected.explored ? 'exploration_post_cache' : 'exploitation',
  base_pctr: Number(inspected.baseCtr.toFixed(4)),
  thompson_bonus: Number(inspected.bonus.toFixed(4)),
  latency_ms: inspected.explored ? 3.3 : 0.2,
}, null, 2)}
                  </pre>
                )}
              </section>
            </div>
          </>
        )}

        {tab === 'Exploration' && (
          <section className={styles.card}>
            <div className={styles.cardTitle}>
              <span>Cold-Start Exploration Pool (0.3% CTR Hierarchical Prior)</span>
              <span className={`${styles.statusPill} ${styles.warnPill}`}>Post-Cache Bandit</span>
            </div>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Category</th>
                  <th>Alpha / Beta</th>
                  <th>Prior Mean</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {CATALOG_ITEMS.map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.title}</strong></td>
                    <td>{item.category}</td>
                    <td>{`${item.alpha} / ${item.beta}`}</td>
                    <td>{`${((item.alpha / (item.alpha + item.beta)) * 100).toFixed(2)}%`}</td>
                    <td>
                      <span className={`${styles.statusPill} ${item.coldStart ? styles.warnPill : styles.okPill}`}>
                        {item.coldStart ? 'Exploring' : 'Mature'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {tab === 'Experiments' && (
          <>
            <div className={styles.headerRow}>
              <div>
                <h1 className={styles.title}>A/B Experiments &amp; Guardrails</h1>
                <p className={styles.subtitle}>Welch&apos;s t-test, Sample Ratio Mismatch checks, ~5% A/A calibration, and CUPED variance reduction.</p>
              </div>
              <div className={styles.actionRow}>
                {EXPERIMENTS.map((e) => (
                  <button
                    key={e.id}
                    type="button"
                    onClick={() => setExpId(e.id)}
                    className={expId === e.id ? styles.primaryBtn : styles.secondaryBtn}
                  >
                    {e.id === 'exp_pop' ? 'vs Popularity' : 'vs Single-Stage'}
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.gridHero}>
              <section className={styles.card}>
                <div className={styles.cardTitle}>
                  <span>{activeExp.name}</span>
                  <span className={`${styles.statusPill} ${styles.okPill}`}>{activeExp.status}</span>
                </div>
                <p className={styles.subtitle} style={{ marginBottom: 16 }}>{`${activeExp.split} · ${activeExp.ciLabel}`}</p>
                {activeExp.bars.map((b) => (
                  <div key={b.metric} className={styles.progressLine}>
                    <div className={styles.progressHead}>
                      <span>{b.metric}</span>
                      <span>{`+${b.pct}% (CI ${b.ciLow}–${b.ciHigh}%)`}</span>
                    </div>
                    <div className={styles.progressTrack}>
                      <div className={styles.progressFill} style={{ width: `${Math.min(100, b.pct)}%`, backgroundColor: b.color }} />
                    </div>
                  </div>
                ))}
              </section>

              <aside className={styles.card}>
                <h2 className={styles.cardTitle}>Statistical Guardrails</h2>
                {activeExp.guardrails.map((g) => (
                  <div key={g.label} className={styles.guardRow}>
                    <div className={styles.progressHead}>
                      <span className={styles.mutedText}>{g.label}</span>
                      <span className={styles.okText}>{g.value}</span>
                    </div>
                  </div>
                ))}
              </aside>
            </div>
          </>
        )}

        {tab === 'Evaluation' && (
          <>
            <div className={styles.headerRow}>
              <div>
                <h1 className={styles.title}>Off-Policy Evaluation</h1>
                <p className={styles.subtitle}>Toggle between IPS, SNIPS, and Doubly-Robust estimators across offline chronological holdout splits.</p>
              </div>
              <div className={styles.actionRow}>
                {['IPS', 'SNIPS', 'DR'].map((est) => (
                  <button
                    key={est}
                    type="button"
                    onClick={() => setEstimator(est)}
                    className={estimator === est ? styles.primaryBtn : styles.secondaryBtn}
                  >
                    {est === 'DR' ? 'Doubly-Robust' : est}
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.grid2}>
              <section className={styles.card}>
                <h2 className={styles.cardTitle}>{`Policy Benchmark (${estimator})`}</h2>
                {OPE_BENCHMARKS[estimator].map((row) => (
                  <div key={row.policy} className={styles.progressLine}>
                    <div className={styles.progressHead}>
                      <span>{row.policy}</span>
                      <span>{`NDCG ${row.ndcg} · Recall ${row.recall}`}</span>
                    </div>
                    <div className={styles.progressTrack}>
                      <div className={styles.progressFill} style={{ width: `${row.score}%`, backgroundColor: row.color }} />
                    </div>
                  </div>
                ))}
              </section>

              <section className={styles.card}>
                <h2 className={styles.cardTitle}>Lift by Segment</h2>
                {SEGMENT_LIFTS.map((seg) => (
                  <div key={seg.segment} className={styles.progressLine}>
                    <div className={styles.progressHead}>
                      <span>{seg.segment}</span>
                      <span>{seg.lift}</span>
                    </div>
                    <div className={styles.progressTrack}>
                      <div className={styles.progressFill} style={{ width: `${seg.pct}%`, backgroundColor: seg.color }} />
                    </div>
                  </div>
                ))}
              </section>
            </div>
          </>
        )}

        {tab === 'Models' && (
          <section className={styles.card}>
            <div className={styles.cardTitle}>
              <span>Chronological Training Split (Zero Leakage Verified)</span>
              <span className={`${styles.statusPill} ${styles.okPill}`}>1.70M Events</span>
            </div>
            <div style={{ display: 'flex', height: 34, borderRadius: 10, overflow: 'hidden', gap: 3, marginBottom: 18 }}>
              <div style={{ width: '63.5%', background: '#2563EB', color: '#fff', fontSize: '0.72rem', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Train · 1.08M (63.5%)</div>
              <div style={{ width: '19.3%', background: '#10B981', color: '#fff', fontSize: '0.7rem', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Val · 328K</div>
              <div style={{ width: '17.2%', background: '#F59E0B', color: '#0f172a', fontSize: '0.7rem', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Test · 291K</div>
            </div>
            <div className={styles.grid4}>
              <div className={styles.statTile}><div className={styles.kpi}><strong>406K</strong><span>Unique Users</span></div></div>
              <div className={styles.statTile}><div className={styles.kpi}><strong>165K</strong><span>Catalog Items</span></div></div>
              <div className={styles.statTile}><div className={styles.kpi}><strong>138</strong><span>Days Span</span></div></div>
              <div className={styles.statTile}><div className={styles.kpi}><strong>0.3%</strong><span>CTR Prior</span></div></div>
            </div>
          </section>
        )}

        {tab === 'Ops' && (
          <div className={styles.gridHero}>
            <section className={styles.card}>
              <div className={styles.cardTitle}>
                <span>Decision Latency Distribution (1 CPU Uncached)</span>
                <span className={styles.badgeChip}>Cached p50: 0.2 ms</span>
              </div>
              <div className={styles.kpiRow}>
                <div className={styles.kpi}><strong>3.3ms</strong><span>Uncached p50</span></div>
                <div className={styles.kpi}><strong>4.1ms</strong><span>Uncached p95</span></div>
                <div className={styles.kpi}><strong>0.2ms</strong><span>Redis Cached p50</span></div>
                <div className={styles.kpi}><strong>0</strong><span>Fallback Alerts</span></div>
              </div>
              <div className={styles.histRow}>
                {LATENCY_HISTOGRAM.map((b) => (
                  <div key={b.bucket} className={styles.histCol}>
                    <div className={`${styles.histBar} ${b.mark ? styles.histMark : ''}`} style={{ height: `${b.h}%` }} />
                    <span className={styles.histLabel}>{b.mark || b.bucket}</span>
                  </div>
                ))}
              </div>
            </section>

            <aside className={styles.card}>
              <h2 className={styles.cardTitle}>Stack Dependencies</h2>
              {[
                ['Qdrant ANN Retrieval', 'Healthy'],
                ['LightGBM Ranker', 'Active'],
                ['Redis Cache Layer', '0.2 ms'],
                ['Prometheus Exporter', 'Scraping'],
                ['NumPy Safe Fallback', 'Standby'],
              ].map(([name, st]) => (
                <div key={name} className={styles.guardRow}>
                  <div className={styles.progressHead}>
                    <span>{name}</span>
                    <span className={`${styles.statusPill} ${styles.okPill}`}>{st}</span>
                  </div>
                </div>
              ))}
            </aside>
          </div>
        )}

        {tab === 'Settings' && (
          <div className={styles.grid2}>
            <section className={styles.card}>
              <h2 className={styles.cardTitle}>Exploration Parameters</h2>
              <p className={styles.subtitle} style={{ marginBottom: 14 }}>
                Hierarchical Beta-Bernoulli Thompson Sampling runs strictly post-cache to preserve cached latency while exposing cold-start SKUs.
              </p>
              <div className={styles.badgeChip}>{`Current cap: ${exploreSlots}/10 · Boost: ${priorBonus.toFixed(2)}`}</div>
            </section>

            <section className={styles.card} style={{ borderColor: '#fed7aa' }}>
              <h2 className={styles.cardTitle} style={{ color: '#c2410c' }}>Danger Zone</h2>
              <p className={styles.subtitle} style={{ marginBottom: 14 }}>
                Resetting exploration state clears simulated bandit posteriors back to the 0.3% global CTR prior.
              </p>
              <button type="button" className={styles.dangerBtn} onClick={() => setResetOpen(true)}>
                Reset exploration state
              </button>
            </section>
          </div>
        )}

        {tab === 'Parcel' && (
          <section className={styles.card}>
            <div className={styles.cardTitle}>
              <span>Picked for you · Live Ranked Slate</span>
              <span className={`${styles.statusPill} ${styles.okPill}`}>Powered by Thompson Sampling</span>
            </div>
            <div className={styles.storeShelf}>
              {slate.slice(0, 5).map((item) => (
                <article key={item.id} className={styles.productCard}>
                  <div
                    className={`${styles.productThumb} ${item.explored ? styles.thumbExplore : styles.thumbDefault}`}
                  >
                    {item.explored && <span className={styles.exploreBadge}>EXPLORE</span>}
                    <ProductGlyph id={item.id} color={item.color} />
                  </div>
                  <strong className={styles.slotTitle}>{item.title}</strong>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'monospace', fontSize: '0.72rem', color: '#475569' }}>
                    <span>{item.price}</span>
                    <span>{`#${item.slot}`}</span>
                  </div>
                </article>
              ))}
            </div>

            <div className={styles.bundleBanner}>
              <div>
                <span className={styles.bundleEyebrow}>PERSONALIZED BUNDLE</span>
                <h3 className={styles.bundleTitle}>Creator Desk Essentials</h3>
                <p className={styles.bundleSub}>Matched to your recent audio, lighting, and keyboard ranking session.</p>
                <button type="button" className={styles.bundleBtn} onClick={() => setTab('Playground')}>
                  Inspect in Playground
                </button>
              </div>
              <div className={styles.bundlePrice}>
                <span>Save 15%</span>
                <strong>$412</strong>
              </div>
            </div>
          </section>
        )}
      </main>

      <footer className={styles.footnote}>
        <span>Metrics from Raghunathareddy GR resume (RetailRocket 1.70M events, 35+ PyTest checks).</span>
        <span>Interactive ranking runs client-side with seeded Thompson Sampling simulation.</span>
      </footer>

      {resetOpen && (
        <div className={styles.modalBackdrop} role="dialog" aria-modal="true" aria-labelledby="reset-title">
          <div className={styles.modalCard}>
            <h2 id="reset-title" className={styles.cardTitle} style={{ marginBottom: 0 }}>Reset exploration state?</h2>
            <p className={styles.subtitle}>
              This resets simulated Beta-Bernoulli posteriors back to the default 0.3% CTR prior and restores 2/10 exploration slots.
            </p>
            <div className={styles.actionRow} style={{ justifyContent: 'flex-end' }}>
              <button type="button" className={styles.secondaryBtn} onClick={() => setResetOpen(false)}>Cancel</button>
              <button type="button" className={styles.dangerBtn} onClick={handleReset}>Reset state</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
