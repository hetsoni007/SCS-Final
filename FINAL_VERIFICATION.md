# Additional verification

The final build includes deferred GPU probing for reduced-motion visitors, batched reveal scanning and consent-gated loading of Google and Meta tags.

The previous Lighthouse desktop run scored 76 for performance, 100 for accessibility, 96 for best practices and 100 for SEO. LCP was 1.7 seconds, CLS 0.011 and total blocking time 1,030 ms. The preceding run scored 77 for performance. These are single local runs before the final consent change. The 95 performance target remains unmet.

The final production build, lint and 18 unit tests passed. Typechecking passed after the consent change. Browser crawl and mocked journeys were performed on the preceding build. Production tag configuration, live delivery, full WCAG 2.2 conformance and field metrics remain unverified.
