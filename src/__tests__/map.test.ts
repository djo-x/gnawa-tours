/**
 * @jest-environment node
 */
import { mapPoints, placeLabels, projectPoint } from "@/components/site/map";
import type { Program } from "@/types/program";

const trip = (slug: string, lat: number | null, lng: number | null) =>
  ({ slug, title: slug.replace(/-/g, " "), duration: "5 jours", latitude: lat, longitude: lng }) as Program;

describe("engraved map", () => {
  it("skips trips without a position", () => {
    const pts = mapPoints([trip("a", 24.3, 10.9), trip("b", null, null), trip("c", 25.4, null)]);
    expect(pts.map((p) => p.slug)).toEqual(["a"]);
  });

  it("clamps points outside the inset to its edge", () => {
    const [x, y] = projectPoint(36.7, 3.06); // Alger, far outside the inset
    expect(Math.hypot(x - 800, y - 330)).toBeLessThanOrEqual(214);
    const [x2, y2] = projectPoint(24.687, 9.651); // Sefar, inside
    expect(Math.hypot(x2 - 800, y2 - 330)).toBeLessThan(214);
  });

  it("keeps labels apart when trips are added", () => {
    const programs = [
      trip("tadrart-rouge", 24.2929, 10.9334),
      trip("ihrir", 25.41, 8.41),
      trip("sefar", 24.687, 9.651),
      trip("tamrit", 24.65, 9.62),
      trip("essendilene", 24.45, 9.15),
      trip("erg-admer", 24.9, 9.3),
    ];
    const pts = mapPoints(programs);
    const labels = placeLabels(pts, 22);
    const boxes = labels.map((l, i) => {
      const w = pts[i].title.length * 11 + 4;
      const x1 = l.anchor === "start" ? l.x : l.anchor === "end" ? l.x - w : l.x - w / 2;
      return [x1, l.y - 17.6, x1 + w, l.y + 5.5];
    });
    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++) {
        const [a, b] = [boxes[i], boxes[j]];
        const overlap = a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
        expect(overlap).toBe(false);
      }
  });
});
