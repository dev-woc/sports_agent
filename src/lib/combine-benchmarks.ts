// Division benchmark data embedded into the AI system prompt.
// Values are typical ranges for each division level.
// Claude uses these as context for benchmarking athlete metrics.

export const COMBINE_BENCHMARK_CONTEXT = `
## Division Benchmark Reference

### Football (NFL Combine / College Averages)
| Metric | D1 Elite | D1 Avg | D2 | D3/NAIA | HS Elite |
|--------|----------|--------|-----|---------|----------|
| 40-Yard Dash (QB) | <4.55 | 4.65 | 4.75 | 4.90 | 4.90 |
| 40-Yard Dash (WR/CB) | <4.40 | 4.45 | 4.55 | 4.65 | 4.65 |
| 40-Yard Dash (RB) | <4.45 | 4.52 | 4.60 | 4.72 | 4.72 |
| 40-Yard Dash (OL/DL) | <4.80 | 5.05 | 5.20 | 5.40 | 5.35 |
| Vertical Jump | >36" | 33" | 31" | 28" | 30" |
| Broad Jump | >130" | 122" | 116" | 108" | 112" |
| Bench Press (225) | >25 reps | 20 reps | 17 reps | 14 reps | 15 reps |
| 20-Yard Shuttle | <4.10 | 4.25 | 4.35 | 4.50 | 4.45 |
| 3-Cone | <6.70 | 6.90 | 7.10 | 7.35 | 7.20 |

### Men's Basketball (NBA Combine / College Averages)
| Metric | NBA-Level | D1 Elite | D1 Avg | D2 | D3/NAIA |
|--------|-----------|----------|--------|-----|---------|
| Standing Vertical | >30" | 28" | 26" | 24" | 22" |
| Max Vertical | >37" | 34" | 31" | 28" | 25" |
| Lane Agility | <10.5s | 10.8s | 11.2s | 11.6s | 12.0s |
| 3/4 Court Sprint | <3.0s | 3.1s | 3.2s | 3.4s | 3.6s |

### Women's Basketball
| Metric | WNBA-Level | D1 Elite | D1 Avg | D2 | D3/NAIA |
|--------|-----------|----------|--------|-----|---------|
| Standing Vertical | >26" | 24" | 22" | 20" | 18" |
| Max Vertical | >32" | 29" | 27" | 24" | 22" |
| Lane Agility | <11.0s | 11.4s | 11.8s | 12.2s | 12.8s |

### Baseball (MLB Scout / College Averages)
| Metric | MLB-Level | D1 Elite | D1 Avg | D2 | D3/NAIA |
|--------|-----------|----------|--------|-----|---------|
| 60-Yard Dash | <6.5s | 6.6s | 6.85s | 7.1s | 7.4s |
| Exit Velocity (OF) | >105 mph | 95 mph | 88 mph | 82 mph | 76 mph |
| Exit Velocity (IF) | >100 mph | 90 mph | 84 mph | 78 mph | 72 mph |
| Arm Velocity (OF) | >92 mph | 87 mph | 82 mph | 75 mph | 68 mph |
| Pop Time (C) | <1.90s | 1.95s | 2.0s | 2.1s | 2.2s |

### Softball (NPF / College Averages)
| Metric | Elite | D1 Avg | D2 | D3/NAIA |
|--------|-------|--------|-----|---------|
| 60-Yard Dash | <7.0s | 7.2s | 7.5s | 7.8s |
| Exit Velocity | >78 mph | 72 mph | 66 mph | 60 mph |
| Pitch Velocity | >67 mph | 63 mph | 58 mph | 53 mph |

### Soccer (MLS / College Averages)
| Metric | Pro-Level | D1 Elite | D1 Avg | D2 | D3/NAIA |
|--------|-----------|----------|--------|-----|---------|
| 40m Sprint | <4.8s | 5.0s | 5.2s | 5.4s | 5.7s |
| Yo-Yo Test | Level 21+ | Level 20 | Level 18 | Level 16 | Level 14 |
| T-Agility | <8.5s | 9.2s | 9.6s | 10.0s | 10.5s |

### Track & Field
Compare to NCAA qualifying standards and state championship averages for the specific event.
Use USATF Junior/Senior standards as benchmarks where relevant.

### Swimming
Compare to NCAA B-cut (D2/D3 invitation) and A-cut (D1 invitation) standards for the specific event.

### Wrestling
Evaluate relative strength (bench / body weight ratio >1.3x is excellent for D1; squat / body weight >2.0x excellent).
Cardio capacity and weight management are key differentiators at the D1 level.

### Volleyball
| Metric | Pro-Level | D1 Elite | D1 Avg | D2 | D3/NAIA |
|--------|-----------|----------|--------|-----|---------|
| Block Jump Reach | 122"+ | 118" | 114" | 110" | 106" |
| Attack Jump Reach | 124"+ | 120" | 116" | 112" | 108" |
| Approach Vertical | 28"+ | 24" | 22" | 20" | 18" |
`;
