// Verified metrics from Raghunathareddy GR's cascade-recsys resume entry
// + representative retail catalog items for interactive client-side Thompson Sampling demos.

export const OVERVIEW_FUNNEL = [
  { label: 'Events', value: '1.70M', sub: '138 days', pct: 100, color: '#2563EB' },
  { label: 'NDCG@10', value: '0.0070', sub: '+79% vs pop', pct: 80, color: '#10B981' },
  { label: 'Recall@10', value: '0.0106', sub: '+71% vs pop', pct: 64, color: '#4F46E5' },
  { label: 'p50 Uncached', value: '3.3 ms', sub: '0.2 ms cached', pct: 46, color: '#F59E0B' },
]

export const LATENCY_SERIES = [
  { day: 'D1', p50: 3.1, p95: 3.9 },
  { day: 'D5', p50: 3.2, p95: 4.0 },
  { day: 'D10', p50: 3.4, p95: 4.2 },
  { day: 'D15', p50: 3.1, p95: 3.8 },
  { day: 'D20', p50: 3.3, p95: 4.1 },
  { day: 'D25', p50: 3.2, p95: 4.0 },
  { day: 'D30', p50: 3.3, p95: 4.1 },
]

export const CATALOG_ITEMS = [
  { id: 'sku_anc_01', title: 'Studio ANC Headphones', category: 'Audio', price: '$299', baseCtr: 0.048, alpha: 46, beta: 912, coldStart: false, color: '#2563EB' },
  { id: 'sku_lamp_02', title: 'Arc Desk Lamp', category: 'Lighting', price: '$129', baseCtr: 0.041, alpha: 38, beta: 888, coldStart: false, color: '#F59E0B' },
  { id: 'sku_flask_03', title: 'Hydro Thermal Bottle', category: 'Everyday', price: '$44', baseCtr: 0.039, alpha: 33, beta: 814, coldStart: false, color: '#10B981' },
  { id: 'sku_cam_04', title: 'Mirrorless Camera M4', category: 'Cameras', price: '$849', baseCtr: 0.029, alpha: 3, beta: 99, coldStart: true, color: '#F59E0B' },
  { id: 'sku_key_05', title: 'Keychron Q1 Pro', category: 'Keyboards', price: '$199', baseCtr: 0.044, alpha: 42, beta: 910, coldStart: false, color: '#4F46E5' },
  { id: 'sku_spk_06', title: 'Nearfield Studio Speaker', category: 'Audio', price: '$249', baseCtr: 0.035, alpha: 26, beta: 720, coldStart: false, color: '#2563EB' },
  { id: 'sku_pour_07', title: 'Ceramic Pour-Over Kit', category: 'Kitchen', price: '$68', baseCtr: 0.027, alpha: 2, beta: 64, coldStart: true, color: '#F43F5E' },
  { id: 'sku_mat_08', title: 'Wool Felt Desk Mat', category: 'Desk', price: '$52', baseCtr: 0.033, alpha: 22, beta: 642, coldStart: false, color: '#10B981' },
  { id: 'sku_pack_09', title: 'Cordura Travel Pack', category: 'Carry', price: '$189', baseCtr: 0.026, alpha: 2, beta: 75, coldStart: true, color: '#F59E0B' },
  { id: 'sku_hub_10', title: 'Thunderbolt 4 Dock', category: 'Desk', price: '$229', baseCtr: 0.037, alpha: 29, beta: 755, coldStart: false, color: '#4F46E5' },
]

export const EXPERIMENTS = [
  {
    id: 'exp_pop',
    name: 'Two-Stage + Bandit vs Popularity',
    status: 'Winner · p < 0.001',
    split: '50 / 50 · 14 days',
    liftLabel: '+89.5%',
    ciLabel: '95% CI: 74% – 105%',
    bars: [
      { metric: 'Simulated CTR Lift', pct: 89.5, ciLow: 74, ciHigh: 105, color: '#10B981' },
      { metric: 'NDCG@10 (0.0039 → 0.0070)', pct: 79, ciLow: 68, ciHigh: 89, color: '#2563EB' },
      { metric: 'Recall@10 (0.0062 → 0.0106)', pct: 71, ciLow: 60, ciHigh: 81, color: '#4F46E5' },
    ],
    guardrails: [
      { label: 'p99 Latency Delta', value: '+0.4 ms', ok: true },
      { label: 'SRM p-value', value: '0.42 (Pass)', ok: true },
      { label: 'A/A Calibration FPR', value: '~5.0%', ok: true },
      { label: 'CUPED Variance Gain', value: '~1% @ 0.2 clk/u', ok: true },
    ],
  },
  {
    id: 'exp_single',
    name: 'Two-Stage + Bandit vs Single-Stage',
    status: 'Winner · p < 0.01',
    split: '50 / 50 · 14 days',
    liftLabel: '+19.5%',
    ciLabel: '95% CI: 9% – 30%',
    bars: [
      { metric: 'Simulated CTR Lift', pct: 19.5, ciLow: 9, ciHigh: 30, color: '#10B981' },
      { metric: 'Long-Tail Discovery', pct: 34, ciLow: 22, ciHigh: 46, color: '#F59E0B' },
      { metric: 'Cold-Start Coverage', pct: 28, ciLow: 18, ciHigh: 39, color: '#2563EB' },
    ],
    guardrails: [
      { label: 'Welch t-test', value: 'Significant', ok: true },
      { label: 'SRM Check', value: 'Pass', ok: true },
      { label: 'Fallback Rate', value: '0.00%', ok: true },
      { label: 'Cache Hit p50', value: '0.2 ms', ok: true },
    ],
  },
]

export const OPE_BENCHMARKS = {
  IPS: [
    { policy: 'Two-Stage Bandit', ndcg: '0.0070', recall: '0.0106', score: 94, color: '#2563EB' },
    { policy: 'Two-Stage (No Explore)', ndcg: '0.0063', recall: '0.0094', score: 82, color: '#10B981' },
    { policy: 'Single-Stage Qdrant', ndcg: '0.0054', recall: '0.0082', score: 69, color: '#F59E0B' },
    { policy: 'Popularity Baseline', ndcg: '0.0039', recall: '0.0062', score: 48, color: '#F43F5E' },
  ],
  SNIPS: [
    { policy: 'Two-Stage Bandit', ndcg: '0.0070', recall: '0.0106', score: 92, color: '#2563EB' },
    { policy: 'Two-Stage (No Explore)', ndcg: '0.0063', recall: '0.0094', score: 80, color: '#10B981' },
    { policy: 'Single-Stage Qdrant', ndcg: '0.0054', recall: '0.0082', score: 66, color: '#F59E0B' },
    { policy: 'Popularity Baseline', ndcg: '0.0039', recall: '0.0062', score: 47, color: '#F43F5E' },
  ],
  DR: [
    { policy: 'Two-Stage Bandit', ndcg: '0.0070', recall: '0.0106', score: 96, color: '#2563EB' },
    { policy: 'Two-Stage (No Explore)', ndcg: '0.0063', recall: '0.0094', score: 83, color: '#10B981' },
    { policy: 'Single-Stage Qdrant', ndcg: '0.0054', recall: '0.0082', score: 70, color: '#F59E0B' },
    { policy: 'Popularity Baseline', ndcg: '0.0039', recall: '0.0062', score: 49, color: '#F43F5E' },
  ],
}

export const SEGMENT_LIFTS = [
  { segment: 'New shoppers (cold start)', lift: '+24.0%', pct: 88, color: '#10B981' },
  { segment: 'Long-tail SKUs', lift: '+18.4%', pct: 74, color: '#F59E0B' },
  { segment: 'Returning visitors', lift: '+12.2%', pct: 58, color: '#2563EB' },
  { segment: 'Mobile web sessions', lift: '+9.8%', pct: 46, color: '#4F46E5' },
]

export const LATENCY_HISTOGRAM = [
  { bucket: '1ms', h: 18 },
  { bucket: '1.5ms', h: 32 },
  { bucket: '2ms', h: 58 },
  { bucket: '2.5ms', h: 80 },
  { bucket: '3ms', h: 96 },
  { bucket: '3.3ms', h: 100, mark: 'p50' },
  { bucket: '3.6ms', h: 84 },
  { bucket: '3.9ms', h: 61 },
  { bucket: '4.1ms', h: 42, mark: 'p95' },
  { bucket: '4.5ms', h: 24 },
  { bucket: '5ms', h: 14 },
  { bucket: '6ms+', h: 7 },
]
