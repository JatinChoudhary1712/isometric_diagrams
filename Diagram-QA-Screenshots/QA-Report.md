# Isometric Diagram QA — Server Stack Motion Preview
Date: 30 December 2026
Scope: all 13 tabs on the localhost preview; desktop light-theme screenshots. This is a visual review of sampled animation frames, not a frame-by-frame animation, dark-theme, responsive, or code audit.

## Findings

| Diagram | Assessment | Issue location and suggested change |
|---|---|---|
| Tower | Pass | No obvious clipping, misalignment or broken outline in this frame. Verify rotational pivot across a full fan cycle. |
| GPU | Pass | No obvious rendering defect. Cable terminations, rack and fan depth are coherent in the captured frame. |
| Load Balancer | Medium — clarity | Behind and to the right of the router: the active green connection is easy to see, but the routes to the other servers are mostly occluded by the boxes. Keep all routes visibly distinguishable and animate the selected branch deliberately. |
| Monitoring | Medium — inspect trace | Inside screen: there is a gap between the green marker on the left trace and the first rising segment of the graph. If these should form a single continuous trace, join them or make the separation explicit. Verify whether the gap is intentional animation. |
| Access Control | Low — clarity | Central dark gate panels appear closed while the right pillar displays a green check. Verify the approved-state timing; visually separate locked/closed from approved/open. |
| DNS | Pass | The rotating index-card concept and perspective read clearly in this frame. Verify card pivots and stacking order throughout animation. |
| TLS | Medium — contrast | Certificate seal/lock near lower-left of certificate is very pale. Increase contrast so the security cue remains visible at thumbnail size. |
| API | Medium — outline | The top-left edge of the arch has a small projecting hook/line at the join between the front and upper faces. Inspect the SVG path join and stroke layering. Also, the packet is almost hidden behind the right pillar in the captured frame; ensure traversal can be followed through the arch. |
| Registry | Low — clarity | Dark container on the foreground-right stack appears to sit directly on the white container while the crane is attached. If this represents lifting, add visible separation during the lift, and confirm cable attachment is maintained. |
| Rate Limit | Pass | No obvious geometry or clipping defect in this frame. Verify the animation visibly throttles balls rather than just emitting them. |
| GPU Node | Pass | No obvious geometry defect in the captured frame; green indicators and surrounding blocks are distinct. |
| Eval | Medium — overlap | The floating check-mark badge overlaps the left judge's head and touches the center judge's head. Raise or reposition the badge to preserve avatar silhouettes unless purposeful occlusion is part of the animation. |
| Retrieval | Medium — clarity | Robot faces away from the documents in this sample and all three cards look alike. Ensure approach, selection/highlight and carrying/return are distinguishable across the animation. |

## Priority
1. Inspect API outline at the upper-left arch seam.
2. Inspect the potential Monitoring plot discontinuity.
3. Address Eval badge/avatar overlap.
4. Improve Load Balancer branch legibility and TLS lock-seal contrast.

All 13 illustrations rendered without obvious blank frames or clipped bases in the screenshots, but this does not verify every animation frame. No code was changed.
