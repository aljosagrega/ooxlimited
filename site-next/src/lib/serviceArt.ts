const subjects: Record<string, string> = {
  overview: "The OOX crew building a miniature island on a game controller",
  "rapid-prototyping": "A duck building a platform level from a glowing blueprint",
  "mobile-game-development": "A sprout jumping out of a game on a phone",
  "full-cycle-development": "The OOX pug launching a rocket above the islands",
  "art-design-art-direction": "A sprout painting a tropical island with a rainbow brush",
  "animation-3d-modeling": "A duck inspecting a dragon model and its wireframe",
  "real-time-vfx": "A wizard pug casting a swirl of fire and ice",
  "game-video-ads": "A duck directing a film with a vintage movie camera",
  "co-development": "A pug and a duck celebrating their race car build",
  "platform-porting": "A sprout jumping between a computer and a phone",
  "app-development": "The OOX pug arranging app icons on a phone",
};

export function serviceArt(slug = "overview", small = false) {
  const key = Object.hasOwn(subjects, slug) ? slug : "overview";
  const suffix = small && key !== "overview" ? "-small" : "";
  return { src: "/arcade/services/" + key + suffix + ".webp", alt: subjects[key] };
}
