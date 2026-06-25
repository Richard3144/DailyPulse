# DailyPulse iOS PWA Deployment

## Recommended free route

Use GitHub Pages for the WebPreview PWA. It is free for public repositories on GitHub Free, gives you HTTPS, and works well for a static HTML/CSS/JS app.

## What is already prepared

- `WebPreview/` contains the static app.
- `WebPreview/manifest.webmanifest` enables install-like behavior.
- `WebPreview/service-worker.js` enables offline caching on HTTPS.
- `.github/workflows/deploy-webpreview.yml` deploys `WebPreview/` to GitHub Pages automatically.
- `WebPreview/.nojekyll` disables Jekyll processing so files are served as-is.

## Publish steps

1. Create a GitHub repository, preferably public for the free GitHub Pages path.
2. Upload or push this project to the repository.
3. In GitHub, open `Settings -> Pages`.
4. Set `Source` to `GitHub Actions`.
5. Push to `main` or `master`, or run the workflow manually from the `Actions` tab.
6. After the workflow finishes, GitHub will show the live HTTPS Pages URL.

## iPhone install steps

1. Open the GitHub Pages URL in Safari on iPhone.
2. Tap Share.
3. Tap `Add to Home Screen`.
4. Launch DailyPulse from the home screen icon.

## Notes

- The PWA data is stored in the browser on the device, using local storage.
- If you need App Store distribution later, continue with the SwiftUI project in `DailyPulse.xcodeproj`.
- For App Store review, avoid submitting only a thin web wrapper; keep using the native SwiftUI app for the formal iOS release path.
