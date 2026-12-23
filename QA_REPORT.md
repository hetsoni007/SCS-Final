# QA report

Production static build passed on Next.js 16.5.3. Typecheck and ESLint passed. 18 Node tests passed, including 82,944 app configurations and cloud and widget boundary cases. Mocked enquiry failure, retry and resource download passed before the dependency update.

Chrome checked 111 documents. No horizontal overflow was recorded. Axe reported no violations on the five sampled pages with WCAG 2 A/AA and 2.1 AA tags. Standalone demos have independent markup. Browser harness generated 111 errors from localStorage on about:blank; these are harness errors. Full WCAG 2.2 conformance and production delivery remain unverified.