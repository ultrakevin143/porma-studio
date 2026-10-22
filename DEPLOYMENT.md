# Porma Studio deployment

- Production: https://porma-studio.vercel.app/
- GitHub source: https://github.com/ultrakevin143/porma-studio (private)
- Vercel project: https://vercel.com/kevinmercado987-gmailcoms-projects/porma-studio
- Production branch: main
- Framework: Vite
- Build: npm run build
- Output: dist
- Environment variables: none

Created through the existing Vercel GitHub integration. The first production deployment was verified Ready and used commit ca76d617a9fcfd2b3981c522e54d82677372ebc6. Future pushes to main trigger production updates.

Live checks completed on 22 October 2026:

- Public HTTPS page, manifest, service worker, portrait, and both clothing assets return HTTP 200.
- Portrait preview and formal-attire selection work.
- A mixed 12-piece PDF downloaded successfully and was verified as a PDF file.
- A local synthetic portrait uploaded into the editor successfully.
- On-device background removal completed successfully on the hosted site.
- 390px phone layout has no horizontal overflow and editing tabs remain above the export bar.
- The cached hosted app reloads with the tab offline and downloads a PDF offline.

Browser test captures and sample PDFs are stored locally under .impeccable/review and are excluded from Git and deployment uploads.
