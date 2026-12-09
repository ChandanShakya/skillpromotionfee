# Skill Promotion Fee Guide Nepal

सिप प्रवर्द्धन शुल्क दाखिला तथा प्रमाणीकरण मार्गदर्शन — free guide for
gold/silver/jewellery sellers in Nepal. Nepali default, English option,
on-page Excel builder. All data stays in the visitor's browser
(localStorage); no server, no tracking of entered data.

Live: https://skillpromotionfee.chandanshakya.com.np

## Deploy (GitHub -> Cloudflare Pages)
1. Push this repo to GitHub.
2. Cloudflare -> Workers & Pages -> Create -> Pages -> Connect to Git.
3. Framework preset: Astro. Build command: `npm run build`.
   Output directory: `dist`.
4. Custom domain: `skillpromotionfee.chandanshakya.com.np`.
5. Google Search Console: verify domain, submit `/sitemap.xml`,
   request indexing for the homepage.
