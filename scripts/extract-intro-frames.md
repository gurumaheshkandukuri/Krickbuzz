# Extracting Photorealistic Intro Frames for Krikbuzz Live

`IntroScrollHero.jsx` automatically scrubs `/intro/frame_0001.webp` through `/intro/frame_0060.webp` if present in `client/public/intro/`. If no frames are present, it renders a smooth 60fps Canvas 3D-shaded cricket ball fallback automatically.

## 10-Second Extraction Command (`ffmpeg`)

Place your `.mp4` clip (e.g. from Kling, LTX-Video, or Hugging Face) anywhere on disk and run:

```bash
mkdir -p client/public/intro
ffmpeg -i your-cricket-clip.mp4 -vf "fps=24,scale=1280:-1:flags=lanczos" -frames:v 60 -c:v libwebp -quality 80 -compression_level 4 client/public/intro/frame_%04d.webp
```

Then rebuild or redeploy `client/` — the `<canvas>` player will detect `frame_0001.webp` automatically and scrub all 60 frames on scroll.
