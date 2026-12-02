# Deploy AFTERDARK Web to an iPhone without a Mac

## Host it over HTTPS
A Progressive Web App must be served over HTTPS (localhost is the development exception). Easiest choices:
- GitHub Pages (free static hosting)
- Cloudflare Pages (free static hosting)
- Netlify (static hosting)

Upload the contents of this folder to a new repository or static-site project. Do not put private media files in the repository. Deploy the site and copy its HTTPS address.

## Install on iPhone
1. Open the HTTPS site in Safari on the iPhone.
2. Tap Share.
3. Choose Add to Home Screen.
4. Enable Open as Web App if shown.
5. Tap Add.

## Important iOS constraints
- This PWA is a browser app, not an App Store native app.
- IndexedDB storage is subject to iOS storage eviction, user-cleared website data, and available device space. Keep originals elsewhere.
- The in-app passcode is a convenience screen, not secure encryption. It is not equivalent to Face ID or native iOS app sandbox protection.
- Safari may restrict certain codecs, cross-origin streams, autoplay, and background playback.
- Website pages open in Safari; a PWA cannot reliably embed or extract video from every website.
- Do not host adult videos in the website project. Import files locally or visit lawful third-party services directly. Confirm the service is legal and that its content features consenting adults.
- This self-attestation age gate is not formal age assurance. Distribution and hosting should comply with applicable laws and platform policies.

## Native edition without owning a Mac
Use the included AFTERDARK-iOS-Starter.zip source project with a hosted macOS build service such as Codemagic or a rented cloud Mac.
1. Create a private Git repository and upload the SwiftUI project.
2. Create an Apple Developer account if you want TestFlight/App Store distribution (paid membership is normally required).
3. Connect the repository to Codemagic or another macOS CI provider.
4. Configure an iOS build workflow and signing with your Apple Developer credentials / App Store Connect API key.
5. Build an IPA and distribute through TestFlight or another supported Apple distribution route.
6. Test on your iPhone.

A cloud build service does not remove Apple's signing, review, entitlement, or age-rating requirements. Never give your Apple password to an unknown build service; use its documented secure credential integration.
